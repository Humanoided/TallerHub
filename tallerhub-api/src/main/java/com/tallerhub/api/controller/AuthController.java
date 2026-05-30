package com.tallerhub.api.controller;

import com.tallerhub.api.dto.auth.AuthResponse;
import com.tallerhub.api.dto.auth.LoginRequest;
import com.tallerhub.api.dto.auth.RegisterRequest;
import com.tallerhub.api.dto.auth.UserResponse;
import com.tallerhub.api.exception.ApiException;
import com.tallerhub.api.model.entity.User;
import com.tallerhub.api.repository.UserRepository;
import com.tallerhub.api.security.SecurityUtils;
import com.tallerhub.api.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private static final String REFRESH_COOKIE = "th_refresh";

  @Autowired
  private AuthService authService;

  @Autowired
  private UserRepository userRepository;

  @Value("${app.auth.refresh-token-days:30}")
  private long refreshDays;

  @Value("${app.cookie.secure:false}")
  private boolean cookieSecure;

  @PostMapping("/login")
  public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req, HttpServletRequest httpReq) {
    AuthService.AuthResult result = authService.login(req, userAgent(httpReq), ip(httpReq));
    return withRefreshCookie(ResponseEntity.ok(result.getResponse()), result.getRefreshToken());
  }

  @PostMapping("/register")
  public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req, HttpServletRequest httpReq) {
    AuthService.AuthResult result = authService.register(req, userAgent(httpReq), ip(httpReq));
    return withRefreshCookie(ResponseEntity.status(HttpStatus.CREATED).body(result.getResponse()), result.getRefreshToken());
  }

  @PostMapping("/refresh")
  public ResponseEntity<AuthResponse> refresh(@CookieValue(value = REFRESH_COOKIE, required = false) String refresh,
                                              HttpServletRequest httpReq) {
    AuthService.AuthResult result = authService.refresh(refresh, userAgent(httpReq), ip(httpReq));
    return withRefreshCookie(ResponseEntity.ok(result.getResponse()), result.getRefreshToken());
  }

  @PostMapping("/logout")
  public ResponseEntity<?> logout(@CookieValue(value = REFRESH_COOKIE, required = false) String refresh) {
    authService.logout(refresh);
    ResponseCookie cleared = ResponseCookie.from(REFRESH_COOKIE, "")
        .httpOnly(true)
        .secure(cookieSecure)
        .sameSite("Lax")
        .path("/api/auth")
        .maxAge(Duration.ZERO)
        .build();

    return ResponseEntity.ok()
        .header(HttpHeaders.SET_COOKIE, cleared.toString())
        .body(Map.of("message", "logout_ok"));
  }

  @GetMapping("/me")
  public ResponseEntity<UserResponse> me() {
    Long id = SecurityUtils.currentUserId();
    if (id == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }
    User user = userRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado"));
    return ResponseEntity.ok(UserResponse.from(user));
  }

  private ResponseEntity<AuthResponse> withRefreshCookie(ResponseEntity<AuthResponse> response, String refreshToken) {
    ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, refreshToken)
        .httpOnly(true)
        .secure(cookieSecure)
        .sameSite("Lax")
        .path("/api/auth")
        .maxAge(Duration.ofDays(refreshDays))
        .build();

    return ResponseEntity.status(response.getStatusCode())
        .header(HttpHeaders.SET_COOKIE, cookie.toString())
        .body(response.getBody());
  }

  private String userAgent(HttpServletRequest req) {
    return req.getHeader("User-Agent");
  }

  private String ip(HttpServletRequest req) {
    // Para producción, se manejaría X-Forwarded-For, etc.
    return req.getRemoteAddr();
  }
}
