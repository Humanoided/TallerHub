package com.tallerhub.api.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Registro de usuario.
 *
 * Nota: en un producto real, el rol no se permitiría desde el registro público.
 * Para demo/academia lo dejamos opcional (por defecto ATTENDEE).
 */
public class RegisterRequest {

  @NotBlank(message = "El nombre es obligatorio")
  @Size(max = 120, message = "El nombre no puede exceder 120 caracteres")
  private String name;

  @NotBlank(message = "El email es obligatorio")
  @Email(message = "Email inválido")
  private String email;

  @NotBlank(message = "La contraseña es obligatoria")
  @Size(min = 4, max = 64, message = "La contraseña debe tener entre 4 y 64 caracteres")
  private String password;

  // ADMIN | ORGANIZER | ATTENDEE
  private String role;

  public RegisterRequest() {
  }

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public String getEmail() {
    return email;
  }

  public void setEmail(String email) {
    this.email = email;
  }

  public String getPassword() {
    return password;
  }

  public void setPassword(String password) {
    this.password = password;
  }

  public String getRole() {
    return role;
  }

  public void setRole(String role) {
    this.role = role;
  }
}
