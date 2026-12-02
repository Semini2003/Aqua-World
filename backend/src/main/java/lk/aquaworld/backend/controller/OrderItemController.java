
package lk.aquaworld.backend.controller;

import lk.aquaworld.backend.entity.OrderItem;
import lk.aquaworld.backend.service.OrderItemService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/order-items")
@CrossOrigin(origins = "http://localhost:5173")
public class OrderItemController {

    private final OrderItemService orderItemService;

    public OrderItemController(OrderItemService orderItemService) {
        this.orderItemService = orderItemService;
    }

    @GetMapping
    public List<OrderItem> getAllOrderItems() {
        return orderItemService.getAllOrderItems();
    }

    @PostMapping
    public ResponseEntity<OrderItem> createOrderItem(
            @RequestBody OrderItem orderItem) {

        OrderItem savedItem =
                orderItemService.saveOrderItem(orderItem);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedItem);
    }
}
