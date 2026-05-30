package com.tallerhub.api.security;

import com.tallerhub.api.model.entity.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

/**
 * Adaptador de nuestra entidad User al contrato UserDetails de Spring Security.
 */
public class UserDetailsImpl implements UserDetails {

  private final Long id;
  private final String email;
  private final String passwordHash;
  private final String role;

  public UserDetailsImpl(Long id, String email, String passwordHash, String role) {
    this.id = id;
    this.email = email;
    this.passwordHash = passwordHash;
    this.role = role;
  }

  public static UserDetailsImpl from(User user) {
    return new UserDetailsImpl(
        user.getId(),
        user.getEmail(),
        user.getPasswordHash(),
        user.getRole() == null ? "ATTENDEE" : user.getRole().name()
    );
  }

  public Long getId() {
    return id;
  }

  public String getRole() {
    return role;
  }

  @Override
  public Collection<? extends GrantedAuthority> getAuthorities() {
    return List.of(new SimpleGrantedAuthority("ROLE_" + role));
  }

  @Override
  public String getPassword() {
    return passwordHash;
  }

  @Override
  public String getUsername() {
    return email;
  }

  @Override
  public boolean isAccountNonExpired() {
    return true;
  }

  @Override
  public boolean isAccountNonLocked() {
    return true;
  }

  @Override
  public boolean isCredentialsNonExpired() {
    return true;
  }

  @Override
  public boolean isEnabled() {
    return true;
  }
}
