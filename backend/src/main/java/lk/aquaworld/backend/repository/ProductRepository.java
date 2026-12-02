package lk.aquaworld.backend.repository;

import lk.aquaworld.backend.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {

}