package lk.aquaworld.backend.service;

import lk.aquaworld.backend.entity.DeliveryZone;
import lk.aquaworld.backend.repository.DeliveryZoneRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DeliveryZoneService {

    private final DeliveryZoneRepository deliveryZoneRepository;

    public DeliveryZoneService(DeliveryZoneRepository deliveryZoneRepository) {
        this.deliveryZoneRepository = deliveryZoneRepository;
    }

    public List<DeliveryZone> getAllDeliveryZones() {
        return deliveryZoneRepository.findAll();
    }
}