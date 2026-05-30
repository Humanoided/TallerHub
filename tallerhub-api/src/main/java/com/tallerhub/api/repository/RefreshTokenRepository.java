package com.tallerhub.api.repository;

import com.tallerhub.api.model.entity.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
  List<RefreshToken> findByUser_Id(Long userId);
  Optional<RefreshToken> findByTokenHash(String tokenHash);

  Optional<RefreshToken> findByTokenHashAndRevokedAtIsNull(String tokenHash);
}
