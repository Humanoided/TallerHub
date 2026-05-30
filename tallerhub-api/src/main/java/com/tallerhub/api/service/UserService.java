package com.tallerhub.api.service;

import com.tallerhub.api.exception.ApiException;
import com.tallerhub.api.model.entity.User;
import com.tallerhub.api.model.enums.UserRole;
import com.tallerhub.api.repository.UserRepository;
import com.tallerhub.api.util.ValidationUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {

  @Autowired
  private UserRepository userRepository;

  @Autowired
  private PasswordEncoder passwordEncoder;

  public User create(User user) {
    if (user == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El usuario es requerido");
    }

    if (ValidationUtils.isBlank(user.getName())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El nombre es obligatorio");
    }

    user.setName(user.getName().trim());

    String email = ValidationUtils.normalizeEmail(user.getEmail());
    if (ValidationUtils.isBlank(email)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El email es obligatorio");
    }
    user.setEmail(email);

    if (ValidationUtils.isBlank(user.getPasswordHash())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña (passwordHash) es obligatoria");
    }

    // Guardamos el hash real (bcrypt). El campo se llama passwordHash pero el cliente envía la contraseña en texto.
    user.setPasswordHash(passwordEncoder.encode(user.getPasswordHash()));

    if (userRepository.existsByEmail(email)) {
      throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario con ese email");
    }

    if (user.getRole() == null) {
      // Por defecto: ATTENDEE
      user.setRole(UserRole.ATTENDEE);
    }

    return userRepository.save(user);
  }

  public List<User> findAll() {
    return userRepository.findAll();
  }

  public User findById(Long id) {
    if (id == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El id es requerido");
    }
    return userRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
  }

  public User findByEmail(String email) {
    String normalized = ValidationUtils.normalizeEmail(email);
    if (ValidationUtils.isBlank(normalized)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El email es requerido");
    }
    return userRepository.findByEmail(normalized)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
  }

  public User update(Long id, User changes) {
    if (changes == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es requerido");
    }

    User existing = findById(id);

    if (!ValidationUtils.isBlank(changes.getName())) {
      existing.setName(changes.getName().trim());
    }

    if (!ValidationUtils.isBlank(changes.getEmail())) {
      String newEmail = ValidationUtils.normalizeEmail(changes.getEmail());
      if (!newEmail.equals(existing.getEmail())) {
        if (userRepository.existsByEmail(newEmail)) {
          throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario con ese email");
        }
        existing.setEmail(newEmail);
      }
    }

    if (!ValidationUtils.isBlank(changes.getPasswordHash())) {
      existing.setPasswordHash(passwordEncoder.encode(changes.getPasswordHash()));
    }

    if (changes.getRole() != null) {
      existing.setRole(changes.getRole());
    }

    return userRepository.save(existing);
  }

  public boolean delete(Long id) {
    User existing = findById(id);
    userRepository.delete(existing);
    return true;
  }
}
