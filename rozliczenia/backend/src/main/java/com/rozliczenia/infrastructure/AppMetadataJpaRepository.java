package com.rozliczenia.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * Spring Data JPA repository dla encji AppMetadataEntity.
 * Prywatny dla pakietu infrastructure — eksponowany przez adapter.
 */
interface AppMetadataJpaRepository extends JpaRepository<AppMetadataEntity, Long> {

    Optional<AppMetadataEntity> findByKey(String key);
}
