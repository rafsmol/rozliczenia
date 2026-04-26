package com.rozliczenia.domain;

import java.time.OffsetDateTime;

public record Contractor(
        Long id,
        String name,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
