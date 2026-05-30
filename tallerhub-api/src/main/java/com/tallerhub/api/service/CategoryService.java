package com.tallerhub.api.service;

import com.tallerhub.api.exception.ApiException;
import com.tallerhub.api.model.entity.Category;
import com.tallerhub.api.repository.CategoryRepository;
import com.tallerhub.api.util.ValidationUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {

  @Autowired
  private CategoryRepository categoryRepository;

  public Category create(Category category) {
    if (category == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "La categoría es requerida");
    }
    if (ValidationUtils.isBlank(category.getName())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El nombre de la categoría es obligatorio");
    }

    String name = category.getName().trim();
    category.setName(name);

    if (categoryRepository.existsByNameIgnoreCase(name)) {
      throw new ApiException(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre");
    }

    return categoryRepository.save(category);
  }

  public List<Category> findAll() {
    return categoryRepository.findAll();
  }

  public Category findById(Long id) {
    if (id == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El id es requerido");
    }
    return categoryRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Categoría no encontrada"));
  }

  public Category findByName(String name) {
    if (ValidationUtils.isBlank(name)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El nombre es requerido");
    }
    return categoryRepository.findByNameIgnoreCase(name.trim())
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Categoría no encontrada"));
  }

  public Category update(Long id, Category changes) {
    if (changes == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es requerido");
    }

    Category existing = findById(id);

    if (!ValidationUtils.isBlank(changes.getName())) {
      String newName = changes.getName().trim();
      if (!newName.equalsIgnoreCase(existing.getName()) && categoryRepository.existsByNameIgnoreCase(newName)) {
        throw new ApiException(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre");
      }
      existing.setName(newName);
    }

    return categoryRepository.save(existing);
  }

  public boolean delete(Long id) {
    Category existing = findById(id);
    categoryRepository.delete(existing);
    return true;
  }
}
