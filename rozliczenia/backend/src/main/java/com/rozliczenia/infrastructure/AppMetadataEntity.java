package com.rozliczenia.infrastructure;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;

/**
 * Encja JPA mapowana na tabele app_metadata.
 * Adnotacje JPA/Springa sa dozwolone tylko w warstwie infrastructure.
 */
@Entity
@Table(name = "app_metadata")
class AppMetadataEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String key;

    @Column(nullable = false)
    private String value;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    protected AppMetadataEntity() {
    }

    Long getId() {
        return id;
    }

    String getKey() {
        return key;
    }

    String getValue() {
        return value;
    }

    OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}
