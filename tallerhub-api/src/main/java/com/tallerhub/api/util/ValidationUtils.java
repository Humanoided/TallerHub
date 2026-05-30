package com.tallerhub.api.util;

public final class ValidationUtils {

  private ValidationUtils() {
  }

  public static boolean isBlank(String value) {
    return value == null || value.trim().isEmpty();
  }

  public static String normalizeEmail(String email) {
    return email == null ? null : email.trim().toLowerCase();
  }
}
