package lk.aquaworld.backend.controller;

import lk.aquaworld.backend.dto.AdminRequests.ActiveRequest;
import lk.aquaworld.backend.dto.AdminRequests.CustomerRequest;
import lk.aquaworld.backend.dto.AdminRequests.ProductRequest;
import lk.aquaworld.backend.dto.AdminRequests.StatusRequest;
import lk.aquaworld.backend.dto.AdminRequests.StockRequest;
import lk.aquaworld.backend.dto.AdminRequests.ZoneRequest;
import lk.aquaworld.backend.entity.DeliveryZone;
import lk.aquaworld.backend.entity.Product;
import lk.aquaworld.backend.security.AdminTokenService;
import lk.aquaworld.backend.service.AdminService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/**
 * Admin dashboard API. Every route here is protected by AdminAuthInterceptor.
 */
@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173")
public class AdminController {

    private final AdminService adminService;
    private final AdminTokenService tokenService;

    public AdminController(AdminService adminService, AdminTokenService tokenService) {
        this.adminService = adminService;
        this.tokenService = tokenService;
    }

    // ---- Overview ----

    @GetMapping("/stats")
    public Map<String, Object> getStats() {
        return adminService.getStats();
    }

    // ---- Orders ----

    @GetMapping("/orders")
    public List<Map<String, Object>> getOrders() {
        return adminService.listOrders();
    }

    @PutMapping("/orders/{id}/status")
    public Map<String, Object> updateOrderStatus(
            @PathVariable Long id,
            @RequestBody StatusRequest request) {
        return adminService.updateOrderStatus(id, request.status());
    }

    @PutMapping("/orders/{id}/payment-status")
    public Map<String, Object> updatePaymentStatus(
            @PathVariable Long id,
            @RequestBody StatusRequest request) {
        return adminService.updatePaymentStatus(id, request.status());
    }

    // ---- Products ----

    @GetMapping("/products")
    public List<Product> getProducts() {
        return adminService.listProducts();
    }

    @PostMapping("/products")
    public ResponseEntity<Product> createProduct(@RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createProduct(request));
    }

    @PutMapping("/products/{id}")
    public Product updateProduct(@PathVariable Long id, @RequestBody ProductRequest request) {
        return adminService.updateProduct(id, request);
    }

    @PutMapping("/products/{id}/active")
    public Product setProductActive(@PathVariable Long id, @RequestBody ActiveRequest request) {
        return adminService.setProductActive(id, request.isActive());
    }

    @PutMapping("/products/{id}/stock")
    public Product setProductStock(@PathVariable Long id, @RequestBody StockRequest request) {
        return adminService.setProductStock(id, request.stockQuantity());
    }

    // ---- Customers ----

    @GetMapping("/customers")
    public List<Map<String, Object>> getCustomers() {
        return adminService.listCustomers();
    }

    @GetMapping("/customers/{id}")
    public Map<String, Object> getCustomer(@PathVariable Long id) {
        return adminService.getCustomerDetails(id);
    }

    @PutMapping("/customers/{id}")
    public Map<String, Object> updateCustomer(
            @PathVariable Long id,
            @RequestBody CustomerRequest request) {
        return adminService.updateCustomer(id, request);
    }

    @DeleteMapping("/customers/{id}")
    public Map<String, String> deleteCustomer(@PathVariable Long id) {
        adminService.deleteCustomer(id);
        return Map.of("message", "Customer deleted.");
    }

    // ---- Reports ----

    /** Daily sales report. date is optional (yyyy-MM-dd), today by default. */
    @GetMapping("/reports/daily")
    public Map<String, Object> getDailyReport(@RequestParam(name = "date", required = false) String date) {
        return adminService.dailyReport(date);
    }

    // ---- Delivery zones ----

    @GetMapping("/delivery-zones")
    public List<DeliveryZone> getDeliveryZones() {
        return adminService.listDeliveryZones();
    }

    @PutMapping("/delivery-zones/{id}")
    public DeliveryZone updateDeliveryZone(@PathVariable Long id, @RequestBody ZoneRequest request) {
        return adminService.updateDeliveryZone(id, request);
    }

    // ---- Logout ----

    @PostMapping("/logout")
    public Map<String, String> logout(@RequestHeader(value = "Authorization", required = false) String header) {
        if (header != null && header.startsWith("Bearer ")) {
            tokenService.revoke(header.substring(7).trim());
        }
        return Map.of("message", "Logged out.");
    }

    // ---- Errors: send a readable message the dashboard can show ----

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadRequest(IllegalArgumentException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleConflict(DataIntegrityViolationException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "message", "This change conflicts with existing data (for example the email is already used or the record is in use)."));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> handleNotFound(NoSuchElementException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", e.getMessage()));
    }
}
