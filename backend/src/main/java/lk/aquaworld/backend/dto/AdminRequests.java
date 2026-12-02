package lk.aquaworld.backend.dto;

import java.math.BigDecimal;

/** Request bodies used by the admin dashboard. */
public final class AdminRequests {

    private AdminRequests() {
    }

    public record StatusRequest(String status) {
    }

    public record CustomerRequest(String fullName, String email, String phone) {
    }

    public record ActiveRequest(Boolean isActive) {
    }

    public record StockRequest(Integer stockQuantity) {
    }

    public record ZoneRequest(BigDecimal deliveryFee, Boolean isActive) {
    }

    public record ProductRequest(
            Long categoryId,
            String name,
            String description,
            BigDecimal price,
            String productType,
            Integer stockQuantity,
            String size,
            String waterTemp,
            String phLevel,
            String careLevel,
            Boolean isActive) {
    }
}
