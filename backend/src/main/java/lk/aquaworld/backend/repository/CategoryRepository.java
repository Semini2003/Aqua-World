package lk.aquaworld.backend.repository;

import lk.aquaworld.backend.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

}