package com.tallerhub.api.dto.auth;

public class AuthResponse {

  private String accessToken;
  private long expiresInSeconds;
  private UserResponse user;

  public AuthResponse() {
  }

  public AuthResponse(String accessToken, long expiresInSeconds, UserResponse user) {
    this.accessToken = accessToken;
    this.expiresInSeconds = expiresInSeconds;
    this.user = user;
  }

  public String getAccessToken() {
    return accessToken;
  }

  public void setAccessToken(String accessToken) {
    this.accessToken = accessToken;
  }

  public long getExpiresInSeconds() {
    return expiresInSeconds;
  }

  public void setExpiresInSeconds(long expiresInSeconds) {
    this.expiresInSeconds = expiresInSeconds;
  }

  public UserResponse getUser() {
    return user;
  }

  public void setUser(UserResponse user) {
    this.user = user;
  }
}
