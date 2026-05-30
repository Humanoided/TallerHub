package com.tallerhub.api.controller;

import com.tallerhub.api.model.entity.Category;
import com.tallerhub.api.service.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

  @Autowired
  private CategoryService categoryService;

  @PostMapping
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<Category> create(@RequestBody Category category) {
    return ResponseEntity.status(HttpStatus.CREATED).body(categoryService.create(category));
  }

  @GetMapping
  public ResponseEntity<?> findAll() {
    return ResponseEntity.ok(categoryService.findAll());
  }

  @GetMapping("/{id}")
  public ResponseEntity<?> findById(@PathVariable Long id) {
    return ResponseEntity.ok(categoryService.findById(id));
  }

  @GetMapping("/name/{name}")
  public ResponseEntity<?> findByName(@PathVariable String name) {
    return ResponseEntity.ok(categoryService.findByName(name));
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Category changes) {
    return ResponseEntity.ok(categoryService.update(id, changes));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> delete(@PathVariable Long id) {
    boolean deleted = categoryService.delete(id);
    return ResponseEntity.ok(java.util.Map.of("deleted", deleted));
  }
}
