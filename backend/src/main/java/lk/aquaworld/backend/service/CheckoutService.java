
package lk.aquaworld.backend.service;

import lk.aquaworld.backend.dto.CheckoutRequest;
import lk.aquaworld.backend.dto.CheckoutItemRequest;
import lk.aquaworld.backend.entity.Order;
import lk.aquaworld.backend.entity.OrderItem;
import lk.aquaworld.backend.entity.Product;
import lk.aquaworld.backend.repository.OrderRepository;
import lk.aquaworld.backend.repository.OrderItemRepository;
import lk.aquaworld.backend.repository.ProductRepository;
import lk.aquaworld.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
public class CheckoutService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public CheckoutService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ProductRepository productRepository,
            UserRepository userRepository) {

        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Order placeOrder(CheckoutRequest request) {

        if (request.getUserId() == null ||
                !userRepository.existsById(request.getUserId())) {
            throw new RuntimeException("Invalid customer account.");
        }

        if (request.getDeliveryAddress() == null ||
                request.getDeliveryAddress().isBlank()) {
            throw new RuntimeException("Delivery address is required.");
        }

        String paymentMethod = request.getPaymentMethod();

        if (!"CARD".equals(paymentMethod) &&
                !"COD".equals(paymentMethod) &&
                !"PRE_ORDER".equals(paymentMethod)) {
            throw new RuntimeException("Invalid payment method.");
        }

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new RuntimeException("Your cart is empty.");
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        List<OrderItem> orderItems = new ArrayList<>();
        List<Product> productsToUpdate = new ArrayList<>();

        for (CheckoutItemRequest itemRequest : request.getItems()) {

            if (itemRequest.getProductId() == null ||
                    itemRequest.getQuantity() == null ||
                    itemRequest.getQuantity() <= 0) {
                throw new RuntimeException("Invalid product or quantity.");
            }

            Product product = productRepository
                    .findById(itemRequest.getProductId())
                    .orElseThrow(() ->
                            new RuntimeException("Product not found."));

            if (!Boolean.TRUE.equals(product.getIsActive())) {
                throw new RuntimeException(
                        product.getName() + " is not available.");
            }

            if (product.getStockQuantity() == null ||
                    product.getStockQuantity() < itemRequest.getQuantity()) {
                throw new RuntimeException(
                        "Not enough stock for " + product.getName());
            }

            BigDecimal itemTotal = product.getPrice()
                    .multiply(BigDecimal.valueOf(itemRequest.getQuantity()));

            subtotal = subtotal.add(itemTotal);

            OrderItem orderItem = new OrderItem();
            orderItem.setProductId(product.getId());
            orderItem.setQuantity(itemRequest.getQuantity());
            orderItem.setUnitPrice(product.getPrice());

            orderItems.add(orderItem);

            product.setStockQuantity(
                    product.getStockQuantity() - itemRequest.getQuantity());

            productsToUpdate.add(product);
        }

        BigDecimal deliveryFee = BigDecimal.ZERO;
        BigDecimal total = subtotal.add(deliveryFee);

        Order order = new Order();
        order.setUserId(request.getUserId());
        order.setDeliveryAddress(request.getDeliveryAddress());

        order.setProvince(
                request.getProvince() == null ||
                        request.getProvince().isBlank()
                        ? "Western Province"
                        : request.getProvince());

        order.setSubtotal(subtotal);
        order.setDeliveryFee(deliveryFee);
        order.setTotal(total);
        order.setTotalAmount(total);

        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus("PENDING");
        order.setOrderStatus("PENDING");
        order.setStatus("PENDING");

        Order savedOrder = orderRepository.save(order);

        for (OrderItem orderItem : orderItems) {
            orderItem.setOrderId(savedOrder.getId());
        }

        orderItemRepository.saveAll(orderItems);
        productRepository.saveAll(productsToUpdate);

        return savedOrder;
    }
}
