package com.tallerhub.api.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

/**
 * Manejador global de errores (estilo industria).
 *
 * Evita repetir try/catch en cada controlador y estandariza la respuesta.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

  @ExceptionHandler(ApiException.class)
  public ResponseEntity<?> handleApi(ApiException ex, HttpServletRequest req) {
    return ResponseEntity.status(ex.getStatus()).body(Map.of(
        "timestamp", Instant.now().toString(),
        "status", ex.getStatus().value(),
        "error", ex.getMessage(),
        "message", ex.getMessage(),
        "path", req.getRequestURI()
    ));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<?> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest req) {
    Map<String, String> fields = new HashMap<>();
    for (FieldError fe : ex.getBindingResult().getFieldErrors()) {
      fields.put(fe.getField(), fe.getDefaultMessage());
    }
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
        "timestamp", Instant.now().toString(),
        "status", 400,
        "error", "Validación inválida",
        "fields", fields,
        "path", req.getRequestURI()
    ));
  }

  /**
   * JSON mal formado / tipos que no coinciden.
   *
   * Ej: fechas mal parseadas, enum inválido, etc.
   */
  @ExceptionHandler(HttpMessageNotReadableException.class)
  public ResponseEntity<?> handleNotReadable(HttpMessageNotReadableException ex, HttpServletRequest req) {
    String detail = null;
    try {
      Throwable root = ex.getMostSpecificCause();
      detail = root != null ? root.getMessage() : ex.getMessage();
    } catch (Exception ignored) {
      detail = ex.getMessage();
    }

    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
        "timestamp", Instant.now().toString(),
        "status", 400,
        "error", "JSON inválido o datos con formato incorrecto",
        "message", detail,
        "path", req.getRequestURI()
    ));
  }

  /**
   * Errores de base de datos (unique constraint, not null, FK, etc.).
   */
  @ExceptionHandler(DataIntegrityViolationException.class)
  public ResponseEntity<?> handleIntegrity(DataIntegrityViolationException ex, HttpServletRequest req) {
    String detail = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : ex.getMessage();
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
        "timestamp", Instant.now().toString(),
        "status", 400,
        "error", "Violación de integridad de datos",
        "message", detail,
        "path", req.getRequestURI()
    ));
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<?> handleDenied(AccessDeniedException ex, HttpServletRequest req) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
        "timestamp", Instant.now().toString(),
        "status", 403,
        "error", "No tienes permisos para realizar esta acción",
        "path", req.getRequestURI()
    ));
  }

  @ExceptionHandler(AuthenticationException.class)
  public ResponseEntity<?> handleAuth(AuthenticationException ex, HttpServletRequest req) {
    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
        "timestamp", Instant.now().toString(),
        "status", 401,
        "error", "No autenticado",
        "path", req.getRequestURI()
    ));
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<?> handleOther(Exception ex, HttpServletRequest req) {
    String detail = ex.getMessage();
    if (detail == null || detail.isBlank()) {
      detail = ex.getClass().getSimpleName();
    }
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
        "timestamp", Instant.now().toString(),
        "status", 500,
        "error", "Error interno del servidor",
        "message", detail,
        "path", req.getRequestURI()
    ));
  }
}
