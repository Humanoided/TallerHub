package com.tallerhub.api.controller;

import com.tallerhub.api.model.entity.User;
import com.tallerhub.api.security.SecurityUtils;
import com.tallerhub.api.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

  @Autowired
  private UserService userService;

  @PostMapping
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> create(@RequestBody User user) {
    return ResponseEntity.status(HttpStatus.CREATED).body(userService.create(user));
  }

  @GetMapping
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> findAll() {
    return ResponseEntity.ok(userService.findAll());
  }

  @GetMapping("/{id}")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> findById(@PathVariable Long id) {
    if (!SecurityUtils.hasRole("ADMIN")) {
      Long current = SecurityUtils.currentUserId();
      if (current == null || !current.equals(id)) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("error", "No puedes ver otros usuarios"));
      }
    }
    return ResponseEntity.ok(userService.findById(id));
  }

  @GetMapping("/email/{email}")
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> findByEmail(@PathVariable String email) {
    return ResponseEntity.ok(userService.findByEmail(email));
  }

  @PutMapping("/{id}")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> update(@PathVariable Long id, @RequestBody User changes) {
    if (!SecurityUtils.hasRole("ADMIN")) {
      Long current = SecurityUtils.currentUserId();
      if (current == null || !current.equals(id)) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("error", "No puedes editar otros usuarios"));
      }
      // En modo usuario, no permitimos cambiar el rol.
      changes.setRole(null);
    }

    return ResponseEntity.ok(userService.update(id, changes));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> delete(@PathVariable Long id) {
    boolean deleted = userService.delete(id);
    return ResponseEntity.ok(java.util.Map.of("deleted", deleted));
  }
}
