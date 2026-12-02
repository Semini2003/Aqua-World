
package lk.aquaworld.backend.service;

import lk.aquaworld.backend.entity.Order;
import lk.aquaworld.backend.entity.OrderItem;
import lk.aquaworld.backend.entity.Product;
import lk.aquaworld.backend.repository.OrderRepository;
import lk.aquaworld.backend.repository.OrderItemRepository;
import lk.aquaworld.backend.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.HashMap;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ProductRepository productRepository) {

        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
    }

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    public List<Order> getOrdersByUserId(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Map<String, Object>> getOrderItems(Long orderId) {

        List<OrderItem> items =
                orderItemRepository.findByOrderId(orderId);

        return items.stream().map(item -> {

            Product product = productRepository
                    .findById(item.getProductId())
                    .orElse(null);

            Map<String, Object> details = new HashMap<>();

            details.put("productId", item.getProductId());
            details.put("productName",
                    product != null ? product.getName() : "Product unavailable");
            details.put("quantity", item.getQuantity());
            details.put("unitPrice", item.getUnitPrice());
            details.put("subtotal",
                    item.getUnitPrice().multiply(
                            java.math.BigDecimal.valueOf(item.getQuantity())
                    ));

            return details;

        }).toList();
    }

    public Order saveOrder(Order order) {
        return orderRepository.save(order);
    }
}
