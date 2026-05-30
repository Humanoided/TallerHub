package com.tallerhub.api.exception;

import org.springframework.http.HttpStatus;

/**
 * Excepción simple para controlar los errores del servicio y responder
 * con un código HTTP adecuado desde los controladores.
 *
 * (Mantiene el estilo del taller del profesor: try/catch en el controlador,
 * pero permite diferenciar 400/404/409, etc.)
 */
public class ApiException extends RuntimeException {

  private final HttpStatus status;

  public ApiException(HttpStatus status, String message) {
    super(message);
    this.status = status;
  }

  public HttpStatus getStatus() {
    return status;
  }
}
