package lk.aquaworld.backend.service;

import lk.aquaworld.backend.entity.ProductImage;
import lk.aquaworld.backend.repository.ProductImageRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProductImageService {

    private final ProductImageRepository productImageRepository;

    public ProductImageService(ProductImageRepository productImageRepository) {
        this.productImageRepository = productImageRepository;
    }

    public List<ProductImage> getAllProductImages() {
        return productImageRepository.findAll();
    }
}