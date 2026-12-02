package lk.aquaworld.backend.controller;

import lk.aquaworld.backend.dto.CheckoutRequest;
import lk.aquaworld.backend.entity.Order;
import lk.aquaworld.backend.service.CheckoutService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/checkout")
@CrossOrigin(origins = "http://localhost:5173")
public class CheckoutController {

    private final CheckoutService checkoutService;

    public CheckoutController(CheckoutService checkoutService) {
        this.checkoutService = checkoutService;
    }

    @PostMapping
    public ResponseEntity<Order> checkout(
            @RequestBody CheckoutRequest request) {

        Order savedOrder = checkoutService.placeOrder(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedOrder);
    }
}