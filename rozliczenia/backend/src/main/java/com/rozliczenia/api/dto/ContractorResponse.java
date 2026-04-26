package com.rozliczenia.api.dto;

import com.rozliczenia.domain.Contractor;

import java.time.OffsetDateTime;

public record ContractorResponse(
        Long id,
        String name,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static ContractorResponse from(Contractor contractor) {
        return new ContractorResponse(
                contractor.id(),
                contractor.name(),
                contractor.createdAt(),
                contractor.updatedAt()
        );
    }
}
