package com.tallerhub.api.service;

import com.tallerhub.api.exception.ApiException;
import com.tallerhub.api.model.entity.RefreshToken;
import com.tallerhub.api.model.entity.User;
import com.tallerhub.api.repository.RefreshTokenRepository;
import com.tallerhub.api.repository.UserRepository;
import com.tallerhub.api.security.SecurityUtils;
import com.tallerhub.api.util.ValidationUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class RefreshTokenService {

  @Autowired
  private RefreshTokenRepository refreshTokenRepository;

  @Autowired
  private UserRepository userRepository;

  public RefreshToken create(RefreshToken token) {
    if (token == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El refresh token es requerido");
    }
    if (token.getUser() == null || token.getUser().getId() == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "user.id es obligatorio");
    }
    if (ValidationUtils.isBlank(token.getTokenHash())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "tokenHash es obligatorio");
    }
    if (token.getExpiresAt() == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "expiresAt es obligatorio");
    }
    if (!token.getExpiresAt().isAfter(LocalDateTime.now())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "expiresAt debe ser una fecha futura");
    }

    if (refreshTokenRepository.findByTokenHash(token.getTokenHash()).isPresent()) {
      throw new ApiException(HttpStatus.CONFLICT, "Ya existe un token con ese hash");
    }

    User user = userRepository.findById(token.getUser().getId())
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
    token.setUser(user);

    return refreshTokenRepository.save(token);
  }

  public List<RefreshToken> findAll() {
    return refreshTokenRepository.findAll();
  }

  public RefreshToken findById(Long id) {
    if (id == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El id es requerido");
    }
    return refreshTokenRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RefreshToken no encontrado"));
  }

  public RefreshToken findByIdSecured(Long id) {
    RefreshToken token = findById(id);

    if (SecurityUtils.hasRole("ADMIN")) {
      return token;
    }

    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }
    if (token.getUser() == null || token.getUser().getId() == null || !current.equals(token.getUser().getId())) {
      throw new ApiException(HttpStatus.FORBIDDEN, "No puedes ver sesiones de otro usuario");
    }
    return token;
  }

  public List<RefreshToken> findByUserId(Long userId) {
    if (userId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "userId es requerido");
    }
    return refreshTokenRepository.findByUser_Id(userId);
  }

  public List<RefreshToken> findMine() {
    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }
    return refreshTokenRepository.findByUser_Id(current);
  }

  public RefreshToken revoke(Long id) {
    RefreshToken token = findById(id);
    if (token.getRevokedAt() == null) {
      token.setRevokedAt(LocalDateTime.now());
      token = refreshTokenRepository.save(token);
    }
    return token;
  }

  public RefreshToken revokeSecured(Long id) {
    RefreshToken token = findById(id);

    if (!SecurityUtils.hasRole("ADMIN")) {
      Long current = SecurityUtils.currentUserId();
      if (current == null) {
        throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
      }
      if (token.getUser() == null || token.getUser().getId() == null || !current.equals(token.getUser().getId())) {
        throw new ApiException(HttpStatus.FORBIDDEN, "No puedes revocar sesiones de otro usuario");
      }
    }

    return revoke(id);
  }

  public boolean delete(Long id) {
    RefreshToken token = findById(id);
    refreshTokenRepository.delete(token);
    return true;
  }

  public boolean deleteSecured(Long id) {
    RefreshToken token = findById(id);

    if (!SecurityUtils.hasRole("ADMIN")) {
      Long current = SecurityUtils.currentUserId();
      if (current == null) {
        throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
      }
      if (token.getUser() == null || token.getUser().getId() == null || !current.equals(token.getUser().getId())) {
        throw new ApiException(HttpStatus.FORBIDDEN, "No puedes borrar sesiones de otro usuario");
      }
    }

    refreshTokenRepository.delete(token);
    return true;
  }
}
