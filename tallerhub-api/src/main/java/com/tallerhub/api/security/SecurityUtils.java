package com.tallerhub.api.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Utilidades para obtener el usuario autenticado actual.
 */
public final class SecurityUtils {

  private SecurityUtils() {
  }

  public static UserDetailsImpl currentUser() {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth == null || auth.getPrincipal() == null) return null;
    if (auth.getPrincipal() instanceof UserDetailsImpl u) return u;
    return null;
  }

  public static Long currentUserId() {
    UserDetailsImpl u = currentUser();
    return u == null ? null : u.getId();
  }

  public static String currentRole() {
    UserDetailsImpl u = currentUser();
    return u == null ? null : u.getRole();
  }

  public static boolean hasRole(String role) {
    UserDetailsImpl u = currentUser();
    if (u == null) return false;
    return role != null && role.equalsIgnoreCase(u.getRole());
  }
}
