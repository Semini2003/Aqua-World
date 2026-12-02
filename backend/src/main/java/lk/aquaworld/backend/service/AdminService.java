package lk.aquaworld.backend.service;

import lk.aquaworld.backend.dto.AdminRequests.CustomerRequest;
import lk.aquaworld.backend.dto.AdminRequests.ProductRequest;
import lk.aquaworld.backend.dto.AdminRequests.ZoneRequest;
import lk.aquaworld.backend.entity.Address;
import lk.aquaworld.backend.entity.DeliveryZone;
import lk.aquaworld.backend.entity.Order;
import lk.aquaworld.backend.entity.OrderItem;
import lk.aquaworld.backend.entity.Product;
import lk.aquaworld.backend.entity.User;
import lk.aquaworld.backend.repository.AddressRepository;
import lk.aquaworld.backend.repository.CategoryRepository;
import lk.aquaworld.backend.repository.DeliveryZoneRepository;
import lk.aquaworld.backend.repository.OrderItemRepository;
import lk.aquaworld.backend.repository.OrderRepository;
import lk.aquaworld.backend.repository.ProductRepository;
import lk.aquaworld.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AdminService {

    // Same values the database CHECK constraints allow
    private static final List<String> ORDER_STATUSES =
            List.of("PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED");
    private static final Set<String> PAYMENT_STATUSES = Set.of("PENDING", "PAID", "FAILED");
    private static final Set<String> PRODUCT_TYPES = Set.of("UNIQUE", "QUANTITY");
    private static final Set<String> CARE_LEVELS = Set.of("EASY", "MEDIUM", "HARD");

    private static final int LOW_STOCK_LIMIT = 5;

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern PHONE_PATTERN =
            Pattern.compile("^[0-9+()\\- ]{7,20}$");

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final DeliveryZoneRepository deliveryZoneRepository;
    private final AddressRepository addressRepository;

    public AdminService(
            UserRepository userRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            DeliveryZoneRepository deliveryZoneRepository,
            AddressRepository addressRepository) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.deliveryZoneRepository = deliveryZoneRepository;
        this.addressRepository = addressRepository;
    }

    // ------------------------------------------------------------------
    // Overview
    // ------------------------------------------------------------------

    public Map<String, Object> getStats() {
        List<Order> orders = orderRepository.findAll();
        Map<Long, User> usersById = usersById();

        Map<String, Long> statusCounts = new LinkedHashMap<>();
        ORDER_STATUSES.forEach(status -> statusCounts.put(status, 0L));

        BigDecimal revenue = BigDecimal.ZERO;
        long ordersToday = 0;
        LocalDate today = LocalDate.now();

        for (Order order : orders) {
            String status = statusOf(order);
            statusCounts.merge(status, 1L, Long::sum);

            if (!"CANCELLED".equals(status)) {
                revenue = revenue.add(totalOf(order));
            }
            if (order.getCreatedAt() != null && order.getCreatedAt().toLocalDate().equals(today)) {
                ordersToday++;
            }
        }

        List<Map<String, Object>> recentOrders = orders.stream()
                .sorted(newestFirst())
                .limit(5)
                .map(order -> orderSummary(order, usersById))
                .toList();

        List<Map<String, Object>> lowStock = productRepository.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getIsActive()))
                .filter(p -> p.getStockQuantity() != null && p.getStockQuantity() <= LOW_STOCK_LIMIT)
                .sorted(Comparator.comparing(Product::getStockQuantity))
                .map(p -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", p.getId());
                    row.put("name", p.getName());
                    row.put("stockQuantity", p.getStockQuantity());
                    return row;
                })
                .toList();

        long activeProducts = productRepository.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getIsActive()))
                .count();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalOrders", orders.size());
        stats.put("ordersToday", ordersToday);
        stats.put("pendingOrders", statusCounts.getOrDefault("PENDING", 0L));
        stats.put("revenue", revenue);
        stats.put("customers", userRepository.findByRole("CUSTOMER").size());
        stats.put("activeProducts", activeProducts);
        stats.put("lowStockLimit", LOW_STOCK_LIMIT);
        stats.put("statusCounts", statusCounts);
        stats.put("lowStock", lowStock);
        stats.put("recentOrders", recentOrders);
        return stats;
    }

    // ------------------------------------------------------------------
    // Orders
    // ------------------------------------------------------------------

    public List<Map<String, Object>> listOrders() {
        Map<Long, User> usersById = usersById();
        Map<Long, Product> productsById = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        Map<Long, List<OrderItem>> itemsByOrder = orderItemRepository.findAll().stream()
                .collect(Collectors.groupingBy(OrderItem::getOrderId));

        return orderRepository.findAll().stream()
                .sorted(newestFirst())
                .map(order -> orderDetails(
                        order,
                        usersById,
                        productsById,
                        itemsByOrder.getOrDefault(order.getId(), List.of())))
                .toList();
    }

    @Transactional
    public Map<String, Object> updateOrderStatus(Long orderId, String requestedStatus) {
        String newStatus = normalize(requestedStatus);
        if (!ORDER_STATUSES.contains(newStatus)) {
            throw new IllegalArgumentException("Invalid order status.");
        }

        Order order = findOrder(orderId);
        String currentStatus = statusOf(order);

        if (currentStatus.equals(newStatus)) {
            return orderDetailsFor(order);
        }
        if ("CANCELLED".equals(currentStatus) || "DELIVERED".equals(currentStatus)) {
            throw new IllegalArgumentException(
                    "A " + currentStatus.toLowerCase() + " order can't be changed.");
        }

        // Cancelling an order puts the fish back into stock
        if ("CANCELLED".equals(newStatus)) {
            for (OrderItem item : orderItemRepository.findByOrderId(order.getId())) {
                productRepository.findById(item.getProductId()).ifPresent(product -> {
                    int current = product.getStockQuantity() == null ? 0 : product.getStockQuantity();
                    product.setStockQuantity(current + item.getQuantity());
                    productRepository.save(product);
                });
            }
        }

        // The orders table has two status columns, keep both the same
        order.setOrderStatus(newStatus);
        order.setStatus(newStatus);
        orderRepository.save(order);

        return orderDetailsFor(order);
    }

    @Transactional
    public Map<String, Object> updatePaymentStatus(Long orderId, String requestedStatus) {
        String newStatus = normalize(requestedStatus);
        if (!PAYMENT_STATUSES.contains(newStatus)) {
            throw new IllegalArgumentException("Invalid payment status.");
        }

        Order order = findOrder(orderId);
        if ("CANCELLED".equals(statusOf(order))) {
            throw new IllegalArgumentException("A cancelled order can't be changed.");
        }

        order.setPaymentStatus(newStatus);
        orderRepository.save(order);

        return orderDetailsFor(order);
    }

    // ------------------------------------------------------------------
    // Products
    // ------------------------------------------------------------------

    public List<Product> listProducts() {
        return productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .toList();
    }

    @Transactional
    public Product createProduct(ProductRequest request) {
        Product product = new Product();
        product.setIsActive(true);
        applyProductRequest(product, request);
        return productRepository.save(product);
    }

    @Transactional
    public Product updateProduct(Long id, ProductRequest request) {
        Product product = findProduct(id);
        applyProductRequest(product, request);
        return productRepository.save(product);
    }

    @Transactional
    public Product setProductActive(Long id, Boolean active) {
        if (active == null) {
            throw new IllegalArgumentException("isActive is required.");
        }
        Product product = findProduct(id);
        product.setIsActive(active);
        return productRepository.save(product);
    }

    @Transactional
    public Product setProductStock(Long id, Integer stockQuantity) {
        if (stockQuantity == null || stockQuantity < 0) {
            throw new IllegalArgumentException("Stock must be 0 or more.");
        }
        Product product = findProduct(id);
        product.setStockQuantity(stockQuantity);
        return productRepository.save(product);
    }

    private void applyProductRequest(Product product, ProductRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Product details are required.");
        }

        String name = clean(request.name(), 150, "Name");
        if (name == null) {
            throw new IllegalArgumentException("Name is required.");
        }

        if (request.categoryId() == null || !categoryRepository.existsById(request.categoryId())) {
            throw new IllegalArgumentException("Please choose a valid category.");
        }

        if (request.price() == null || request.price().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Price must be more than 0.");
        }
        BigDecimal price = request.price().setScale(2, RoundingMode.HALF_UP);
        if (price.compareTo(new BigDecimal("99999999.99")) > 0) {
            throw new IllegalArgumentException("Price is too large.");
        }

        String productType = normalize(request.productType());
        if (!PRODUCT_TYPES.contains(productType)) {
            throw new IllegalArgumentException("Product type must be UNIQUE or QUANTITY.");
        }

        if (request.stockQuantity() == null || request.stockQuantity() < 0) {
            throw new IllegalArgumentException("Stock must be 0 or more.");
        }

        String careLevel = request.careLevel() == null || request.careLevel().isBlank()
                ? "EASY"
                : normalize(request.careLevel());
        if (!CARE_LEVELS.contains(careLevel)) {
            throw new IllegalArgumentException("Care level must be EASY, MEDIUM or HARD.");
        }

        product.setName(name);
        product.setCategoryId(request.categoryId());
        product.setDescription(clean(request.description(), 4000, "Description"));
        product.setPrice(price);
        product.setProductType(productType);
        product.setStockQuantity(request.stockQuantity());
        product.setSize(clean(request.size(), 50, "Size"));
        product.setWaterTemp(clean(request.waterTemp(), 50, "Water temperature"));
        product.setPhLevel(clean(request.phLevel(), 50, "pH level"));
        product.setCareLevel(careLevel);

        if (request.isActive() != null) {
            product.setIsActive(request.isActive());
        }
    }

    // ------------------------------------------------------------------
    // Customers
    // ------------------------------------------------------------------

    public List<Map<String, Object>> listCustomers() {
        Map<Long, List<Order>> ordersByUser = orderRepository.findAll().stream()
                .collect(Collectors.groupingBy(Order::getUserId));

        return userRepository.findByRole("CUSTOMER").stream()
                .sorted(Comparator.comparing(
                        User::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(user -> customerRow(user, ordersByUser.getOrDefault(user.getId(), List.of())))
                .toList();
    }

    /** One customer with their saved addresses and every order they placed. */
    public Map<String, Object> getCustomerDetails(Long id) {
        User user = findCustomer(id);
        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(id);

        List<Map<String, Object>> addresses = new ArrayList<>();
        for (Address address : addressRepository.findByUserId(id)) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", address.getId());
            row.put("fullName", address.getFullName());
            row.put("phone", address.getPhone());
            row.put("addressLine", address.getAddressLine());
            row.put("city", address.getCity());
            row.put("province", address.getProvince());
            row.put("postalCode", address.getPostalCode());
            addresses.add(row);
        }

        Map<String, Object> view = new LinkedHashMap<>();
        view.put("customer", customerRow(user, orders));
        view.put("addresses", addresses);
        view.put("orders", orders.stream().map(this::orderDetailsFor).toList());
        return view;
    }

    @Transactional
    public Map<String, Object> updateCustomer(Long id, CustomerRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Customer details are required.");
        }
        User user = findCustomer(id);

        String name = clean(request.fullName(), 100, "Name");
        if (name == null) {
            throw new IllegalArgumentException("Name is required.");
        }

        String email = clean(request.email(), 150, "Email");
        if (email == null) {
            throw new IllegalArgumentException("Email is required.");
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        userRepository.findByEmail(email)
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new IllegalArgumentException("Another account already uses this email.");
                });

        String phone = clean(request.phone(), 20, "Phone");
        if (phone != null && !PHONE_PATTERN.matcher(phone).matches()) {
            throw new IllegalArgumentException("Phone number can only have digits, spaces, + ( ) and -.");
        }

        // Only these three fields can change here. Password and role are untouched.
        user.setFullName(name);
        user.setEmail(email);
        user.setPhone(phone);
        userRepository.save(user);

        return customerRow(user, orderRepository.findByUserIdOrderByCreatedAtDesc(id));
    }

    @Transactional
    public void deleteCustomer(Long id) {
        User user = findCustomer(id);

        int orderCount = orderRepository.findByUserIdOrderByCreatedAtDesc(id).size();
        if (orderCount > 0) {
            throw new IllegalArgumentException(
                    user.getFullName() + " has " + orderCount + " order" + (orderCount == 1 ? "" : "s")
                            + ". Orders are kept for your sales records, so this customer can't be deleted.");
        }

        addressRepository.deleteAll(addressRepository.findByUserId(id));
        userRepository.delete(user);
    }

    private Map<String, Object> customerRow(User user, List<Order> orders) {
        BigDecimal totalSpent = orders.stream()
                .filter(o -> !"CANCELLED".equals(statusOf(o)))
                .map(AdminService::totalOf)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        LocalDateTime lastOrder = orders.stream()
                .map(Order::getCreatedAt)
                .filter(d -> d != null)
                .max(Comparator.naturalOrder())
                .orElse(null);

        // The password hash is never sent to the dashboard
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", user.getId());
        row.put("fullName", user.getFullName());
        row.put("email", user.getEmail());
        row.put("phone", user.getPhone());
        row.put("joinedAt", user.getCreatedAt());
        row.put("ordersCount", orders.size());
        row.put("totalSpent", totalSpent);
        row.put("lastOrderAt", lastOrder);
        return row;
    }

    private User findCustomer(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Customer not found."));
        if (!"CUSTOMER".equals(user.getRole())) {
            throw new NoSuchElementException("Customer not found.");
        }
        return user;
    }

    // ------------------------------------------------------------------
    // Daily report
    // ------------------------------------------------------------------

    public Map<String, Object> dailyReport(String dateText) {
        LocalDate date;
        if (dateText == null || dateText.isBlank()) {
            date = LocalDate.now();
        } else {
            try {
                date = LocalDate.parse(dateText.trim());
            } catch (DateTimeParseException e) {
                throw new IllegalArgumentException("Date must look like 2026-12-01.");
            }
        }

        List<Order> allOrders = orderRepository.findAll();
        Map<Long, User> usersById = usersById();
        Map<Long, Product> productsById = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        List<Order> dayOrders = allOrders.stream()
                .filter(o -> o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().equals(date))
                .sorted(Comparator.comparing(Order::getCreatedAt))
                .toList();

        List<Order> counted = dayOrders.stream()
                .filter(o -> !"CANCELLED".equals(statusOf(o)))
                .toList();

        Map<String, Long> statusCounts = new LinkedHashMap<>();
        ORDER_STATUSES.forEach(status -> statusCounts.put(status, 0L));
        dayOrders.forEach(o -> statusCounts.merge(statusOf(o), 1L, Long::sum));

        BigDecimal sales = BigDecimal.ZERO;
        BigDecimal itemsTotal = BigDecimal.ZERO;
        BigDecimal deliveryFees = BigDecimal.ZERO;
        BigDecimal paidAmount = BigDecimal.ZERO;
        Map<String, Map<String, Object>> byMethod = new LinkedHashMap<>();
        Map<String, Map<String, Object>> byProvince = new LinkedHashMap<>();

        for (Order order : counted) {
            BigDecimal total = totalOf(order);
            sales = sales.add(total);
            itemsTotal = itemsTotal.add(order.getSubtotal() == null ? BigDecimal.ZERO : order.getSubtotal());
            deliveryFees = deliveryFees.add(order.getDeliveryFee() == null ? BigDecimal.ZERO : order.getDeliveryFee());
            if ("PAID".equals(order.getPaymentStatus())) {
                paidAmount = paidAmount.add(total);
            }
            addToGroup(byMethod, order.getPaymentMethod() == null ? "Unknown" : order.getPaymentMethod(), total);
            addToGroup(byProvince, order.getProvince() == null ? "Unknown" : order.getProvince(), total);
        }

        // Fish sold today (cancelled orders are left out)
        Map<Long, Map<String, Object>> soldByProduct = new LinkedHashMap<>();
        long fishSold = 0;
        for (Order order : counted) {
            for (OrderItem item : orderItemRepository.findByOrderId(order.getId())) {
                Product product = productsById.get(item.getProductId());
                Map<String, Object> row = soldByProduct.computeIfAbsent(item.getProductId(), key -> {
                    Map<String, Object> created = new LinkedHashMap<>();
                    created.put("productId", key);
                    created.put("productName", product != null ? product.getName() : "Product unavailable");
                    created.put("quantity", 0L);
                    created.put("revenue", BigDecimal.ZERO);
                    return created;
                });
                row.put("quantity", (Long) row.get("quantity") + item.getQuantity());
                row.put("revenue", ((BigDecimal) row.get("revenue"))
                        .add(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()))));
                fishSold += item.getQuantity();
            }
        }
        List<Map<String, Object>> itemsSold = soldByProduct.values().stream()
                .sorted((a, b) -> Long.compare((Long) b.get("quantity"), (Long) a.get("quantity")))
                .toList();

        List<Map<String, Object>> orderRows = new ArrayList<>();
        for (Order order : dayOrders) {
            User customer = usersById.get(order.getUserId());
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", order.getId());
            row.put("createdAt", order.getCreatedAt());
            row.put("customerName", customer != null ? customer.getFullName() : "Unknown customer");
            row.put("province", order.getProvince());
            row.put("total", totalOf(order));
            row.put("paymentMethod", order.getPaymentMethod());
            row.put("paymentStatus", order.getPaymentStatus() == null ? "PENDING" : order.getPaymentStatus());
            row.put("orderStatus", statusOf(order));
            orderRows.add(row);
        }

        long newCustomers = userRepository.findByRole("CUSTOMER").stream()
                .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().toLocalDate().equals(date))
                .count();

        long pendingNow = allOrders.stream().filter(o -> "PENDING".equals(statusOf(o))).count();

        List<Map<String, Object>> lowStock = productRepository.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getIsActive()))
                .filter(p -> p.getStockQuantity() != null && p.getStockQuantity() <= LOW_STOCK_LIMIT)
                .sorted(Comparator.comparing(Product::getStockQuantity))
                .map(p -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", p.getId());
                    row.put("name", p.getName());
                    row.put("stockQuantity", p.getStockQuantity());
                    return row;
                })
                .toList();

        LocalDate previous = date.minusDays(1);
        List<Order> previousCounted = allOrders.stream()
                .filter(o -> o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().equals(previous))
                .filter(o -> !"CANCELLED".equals(statusOf(o)))
                .toList();
        BigDecimal previousSales = previousCounted.stream()
                .map(AdminService::totalOf)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("date", date.toString());
        report.put("generatedAt", LocalDateTime.now());
        report.put("totalOrders", dayOrders.size());
        report.put("countedOrders", counted.size());
        report.put("cancelledOrders", statusCounts.getOrDefault("CANCELLED", 0L));
        report.put("statusCounts", statusCounts);
        report.put("sales", sales);
        report.put("itemsTotal", itemsTotal);
        report.put("deliveryFees", deliveryFees);
        report.put("paidAmount", paidAmount);
        report.put("unpaidAmount", sales.subtract(paidAmount));
        report.put("fishSold", fishSold);
        report.put("newCustomers", newCustomers);
        report.put("byPaymentMethod", groupRows(byMethod, "method"));
        report.put("byProvince", groupRows(byProvince, "province"));
        report.put("itemsSold", itemsSold);
        report.put("orders", orderRows);
        report.put("pendingOrdersNow", pendingNow);
        report.put("lowStockLimit", LOW_STOCK_LIMIT);
        report.put("lowStock", lowStock);
        report.put("previousDayOrders", previousCounted.size());
        report.put("previousDaySales", previousSales);
        return report;
    }

    private static void addToGroup(Map<String, Map<String, Object>> groups, String key, BigDecimal amount) {
        Map<String, Object> group = groups.computeIfAbsent(key, k -> {
            Map<String, Object> created = new LinkedHashMap<>();
            created.put("orders", 0L);
            created.put("amount", BigDecimal.ZERO);
            return created;
        });
        group.put("orders", (Long) group.get("orders") + 1);
        group.put("amount", ((BigDecimal) group.get("amount")).add(amount));
    }

    private static List<Map<String, Object>> groupRows(Map<String, Map<String, Object>> groups, String keyName) {
        List<Map<String, Object>> rows = new ArrayList<>();
        groups.forEach((key, values) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put(keyName, key);
            row.putAll(values);
            rows.add(row);
        });
        return rows;
    }

    // ------------------------------------------------------------------
    // Delivery zones
    // ------------------------------------------------------------------

    public List<DeliveryZone> listDeliveryZones() {
        return deliveryZoneRepository.findAll().stream()
                .sorted(Comparator.comparing(DeliveryZone::getId))
                .toList();
    }

    @Transactional
    public DeliveryZone updateDeliveryZone(Long id, ZoneRequest request) {
        if (request == null || request.deliveryFee() == null
                || request.deliveryFee().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Delivery fee must be 0 or more.");
        }

        DeliveryZone zone = deliveryZoneRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Delivery zone not found."));

        zone.setDeliveryFee(request.deliveryFee().setScale(2, RoundingMode.HALF_UP));
        if (request.isActive() != null) {
            zone.setIsActive(request.isActive());
        }
        return deliveryZoneRepository.save(zone);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private Order findOrder(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Order not found."));
    }

    private Product findProduct(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Product not found."));
    }

    private Map<Long, User> usersById() {
        return userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
    }

    private Map<String, Object> orderDetailsFor(Order order) {
        Map<Long, User> users = new HashMap<>();
        userRepository.findById(order.getUserId()).ifPresent(u -> users.put(u.getId(), u));

        List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
        Map<Long, Product> products = new HashMap<>();
        for (OrderItem item : items) {
            productRepository.findById(item.getProductId())
                    .ifPresent(p -> products.put(p.getId(), p));
        }

        return orderDetails(order, users, products, items);
    }

    private Map<String, Object> orderSummary(Order order, Map<Long, User> usersById) {
        User customer = usersById.get(order.getUserId());

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", order.getId());
        row.put("customerName", customer != null ? customer.getFullName() : "Unknown customer");
        row.put("total", totalOf(order));
        row.put("orderStatus", statusOf(order));
        row.put("createdAt", order.getCreatedAt());
        return row;
    }

    private Map<String, Object> orderDetails(
            Order order,
            Map<Long, User> usersById,
            Map<Long, Product> productsById,
            List<OrderItem> items) {

        User customer = usersById.get(order.getUserId());

        List<Map<String, Object>> itemRows = new ArrayList<>();
        for (OrderItem item : items) {
            Product product = productsById.get(item.getProductId());

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("productId", item.getProductId());
            row.put("productName", product != null ? product.getName() : "Product unavailable");
            row.put("quantity", item.getQuantity());
            row.put("unitPrice", item.getUnitPrice());
            row.put("subtotal", item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            itemRows.add(row);
        }

        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", order.getId());
        view.put("userId", order.getUserId());
        view.put("customerName", customer != null ? customer.getFullName() : "Unknown customer");
        view.put("customerEmail", customer != null ? customer.getEmail() : null);
        view.put("customerPhone", customer != null ? customer.getPhone() : null);
        view.put("deliveryAddress", order.getDeliveryAddress());
        view.put("province", order.getProvince());
        view.put("subtotal", order.getSubtotal());
        view.put("deliveryFee", order.getDeliveryFee());
        view.put("total", totalOf(order));
        view.put("paymentMethod", order.getPaymentMethod());
        view.put("paymentStatus", order.getPaymentStatus() == null ? "PENDING" : order.getPaymentStatus());
        view.put("orderStatus", statusOf(order));
        view.put("createdAt", order.getCreatedAt());
        view.put("items", itemRows);
        return view;
    }

    private static Comparator<Order> newestFirst() {
        return Comparator.comparing(
                Order::getCreatedAt,
                Comparator.nullsLast(Comparator.reverseOrder()));
    }

    private static String statusOf(Order order) {
        return order.getOrderStatus() == null ? "PENDING" : order.getOrderStatus();
    }

    private static BigDecimal totalOf(Order order) {
        return order.getTotal() == null ? BigDecimal.ZERO : order.getTotal();
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toUpperCase();
    }

    /** Trims text, turns blank into null and checks the length. */
    private static String clean(String value, int maxLength, String label) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > maxLength) {
            throw new IllegalArgumentException(label + " is too long (max " + maxLength + " characters).");
        }
        return trimmed;
    }
}
