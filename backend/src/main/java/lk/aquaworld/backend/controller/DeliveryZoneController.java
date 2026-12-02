package lk.aquaworld.backend.controller;

import lk.aquaworld.backend.entity.DeliveryZone;
import lk.aquaworld.backend.service.DeliveryZoneService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/delivery-zones")
@CrossOrigin(origins = "http://localhost:5173")
public class DeliveryZoneController {

    private final DeliveryZoneService deliveryZoneService;

    public DeliveryZoneController(DeliveryZoneService deliveryZoneService) {
        this.deliveryZoneService = deliveryZoneService;
    }

    @GetMapping
    public List<DeliveryZone> getAllDeliveryZones() {
        return deliveryZoneService.getAllDeliveryZones();
    }
}