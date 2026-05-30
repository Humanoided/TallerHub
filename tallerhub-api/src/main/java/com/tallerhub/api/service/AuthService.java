package com.tallerhub.api.service;

import com.tallerhub.api.dto.auth.AuthResponse;
import com.tallerhub.api.dto.auth.LoginRequest;
import com.tallerhub.api.dto.auth.RegisterRequest;
import com.tallerhub.api.dto.auth.UserResponse;
import com.tallerhub.api.exception.ApiException;
import com.tallerhub.api.model.entity.RefreshToken;
import com.tallerhub.api.model.entity.User;
import com.tallerhub.api.model.enums.UserRole;
import com.tallerhub.api.repository.RefreshTokenRepository;
import com.tallerhub.api.repository.UserRepository;
import com.tallerhub.api.security.JwtService;
import com.tallerhub.api.util.ValidationUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class AuthService {

  public static class AuthResult {
    private final AuthResponse response;
    private final String refreshToken;

    public AuthResult(AuthResponse response, String refreshToken) {
      this.response = response;
      this.refreshToken = refreshToken;
    }

    public AuthResponse getResponse() {
      return response;
    }

    public String getRefreshToken() {
      return refreshToken;
    }
  }

  @Autowired
  private UserRepository userRepository;

  @Autowired
  private RefreshTokenRepository refreshTokenRepository;

  @Autowired
  private PasswordEncoder passwordEncoder;

  @Autowired
  private JwtService jwtService;

  @Value("${app.jwt.access-token-minutes:15}")
  private long accessTokenMinutes;

  @Value("${app.auth.refresh-token-days:30}")
  private long refreshTokenDays;

  @Value("${app.auth.allow-role-selection:false}")
  private boolean allowRoleSelection;

  private final SecureRandom secureRandom = new SecureRandom();

  public AuthResult login(LoginRequest req, String userAgent, String ipAddress) {
    String email = ValidationUtils.normalizeEmail(req.getEmail());
    String password = req.getPassword();

    User user = userRepository.findByEmail(email)
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas"));

    if (!passwordEncoder.matches(password, user.getPasswordHash())) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas");
    }

    return issueTokens(user, userAgent, ipAddress);
  }

  public AuthResult register(RegisterRequest req, String userAgent, String ipAddress) {
    String name = req.getName() == null ? null : req.getName().trim();
    String email = ValidationUtils.normalizeEmail(req.getEmail());
    String password = req.getPassword();

    if (ValidationUtils.isBlank(name)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El nombre es obligatorio");
    }
    if (ValidationUtils.isBlank(email)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El email es obligatorio");
    }
    if (ValidationUtils.isBlank(password)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña es obligatoria");
    }

    if (userRepository.existsByEmail(email)) {
      throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario con ese email");
    }

    UserRole role = UserRole.ATTENDEE;
    if (allowRoleSelection && !ValidationUtils.isBlank(req.getRole())) {
      try {
        role = UserRole.valueOf(req.getRole().trim().toUpperCase());
      } catch (Exception ignored) {
        // si mandan algo raro, lo dejamos como attendee
      }
    }

    // En un producto real no permitiríamos registrar ADMIN desde aquí.
    if (role == UserRole.ADMIN) {
      role = UserRole.ATTENDEE;
    }

    User user = new User();
    user.setName(name);
    user.setEmail(email);
    user.setRole(role);
    user.setPasswordHash(passwordEncoder.encode(password));

    user = userRepository.save(user);

    return issueTokens(user, userAgent, ipAddress);
  }

  public AuthResult refresh(String rawRefreshToken, String userAgent, String ipAddress) {
    if (ValidationUtils.isBlank(rawRefreshToken)) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No hay refresh token");
    }

    String tokenHash = sha256Base64(rawRefreshToken.trim());

    RefreshToken existing = refreshTokenRepository.findByTokenHash(tokenHash)
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token inválido"));

    if (existing.getRevokedAt() != null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token revocado");
    }
    if (existing.getExpiresAt() == null || !existing.getExpiresAt().isAfter(LocalDateTime.now())) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token expirado");
    }

    User user = existing.getUser();
    if (user == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token inválido");
    }

    // Rotación: revocamos el token actual y emitimos uno nuevo.
    existing.setRevokedAt(LocalDateTime.now());
    refreshTokenRepository.save(existing);

    return issueTokens(user, userAgent, ipAddress);
  }

  public void logout(String rawRefreshToken) {
    if (ValidationUtils.isBlank(rawRefreshToken)) {
      return;
    }
    String tokenHash = sha256Base64(rawRefreshToken.trim());
    refreshTokenRepository.findByTokenHash(tokenHash).ifPresent(token -> {
      if (token.getRevokedAt() == null) {
        token.setRevokedAt(LocalDateTime.now());
        refreshTokenRepository.save(token);
      }
    });
  }

  private AuthResult issueTokens(User user, String userAgent, String ipAddress) {
    String access = jwtService.generateAccessToken(user);
    long expiresIn = accessTokenMinutes * 60;

    String refreshRaw = generateRefreshToken();
    String refreshHash = sha256Base64(refreshRaw);

    RefreshToken rt = new RefreshToken();
    rt.setUser(user);
    rt.setTokenHash(refreshHash);
    rt.setUserAgent(safeCut(userAgent, 255));
    rt.setIpAddress(safeCut(ipAddress, 64));
    rt.setExpiresAt(LocalDateTime.now().plusDays(refreshTokenDays));
    rt.setRevokedAt(null);
    refreshTokenRepository.save(rt);

    AuthResponse resp = new AuthResponse(access, expiresIn, UserResponse.from(user));
    return new AuthResult(resp, refreshRaw);
  }

  private String generateRefreshToken() {
    byte[] bytes = new byte[32];
    secureRandom.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  private String sha256Base64(String value) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
      return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
    } catch (Exception e) {
      throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo generar hash");
    }
  }

  private String safeCut(String s, int max) {
    if (s == null) return null;
    String t = s.trim();
    if (t.isEmpty()) return null;
    return t.length() <= max ? t : t.substring(0, max);
  }
}
