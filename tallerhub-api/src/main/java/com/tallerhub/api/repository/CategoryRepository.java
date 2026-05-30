package com.tallerhub.api.repository;

import com.tallerhub.api.model.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {
  Optional<Category> findByNameIgnoreCase(String name);
  boolean existsByNameIgnoreCase(String name);
}
