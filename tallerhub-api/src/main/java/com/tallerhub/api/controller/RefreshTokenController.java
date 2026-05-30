package com.tallerhub.api.controller;

import com.tallerhub.api.model.entity.RefreshToken;
import com.tallerhub.api.service.RefreshTokenService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/refresh-tokens")
public class RefreshTokenController {

  @Autowired
  private RefreshTokenService refreshTokenService;

  @PostMapping
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> create(@RequestBody RefreshToken token) {
    return ResponseEntity.status(HttpStatus.CREATED).body(refreshTokenService.create(token));
  }

  @GetMapping
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> findAll() {
    return ResponseEntity.ok(refreshTokenService.findAll());
  }

  @GetMapping("/{id}")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> findById(@PathVariable Long id) {
    return ResponseEntity.ok(refreshTokenService.findByIdSecured(id));
  }

  @GetMapping("/me")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> findMine() {
    return ResponseEntity.ok(refreshTokenService.findMine());
  }

  @GetMapping("/user/{userId}")
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> findByUser(@PathVariable Long userId) {
    return ResponseEntity.ok(refreshTokenService.findByUserId(userId));
  }

  @PutMapping("/{id}/revoke")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> revoke(@PathVariable Long id) {
    return ResponseEntity.ok(refreshTokenService.revokeSecured(id));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> delete(@PathVariable Long id) {
    boolean deleted = refreshTokenService.deleteSecured(id);
    return ResponseEntity.ok(java.util.Map.of("deleted", deleted));
  }
}
