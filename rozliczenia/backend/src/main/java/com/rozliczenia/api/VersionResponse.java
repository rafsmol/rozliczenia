package com.rozliczenia.api;

/**
 * DTO odpowiedzi dla endpointu GET /api/v1/version.
 * Java record — immutable, czytelny kontrakt dla frontendu.
 */
public record VersionResponse(String version) {
}
