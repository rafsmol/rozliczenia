package com.rozliczenia.domain;

import java.time.OffsetDateTime;

/**
 * Czysta klasa domenowa reprezentujaca wpis metadanych aplikacji.
 * Brak adnotacji Springa ani JPA — domena jest izolowana od infrastruktury.
 */
public record AppMetadata(Long id, String key, String value, OffsetDateTime createdAt) {
}
