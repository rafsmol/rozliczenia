package com.rozliczenia.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record StatementItem(
        Long id,
        Long statementId,
        Long contractorId,
        String contractorName,
        int itemNumber,
        ItemType type,
        BigDecimal amount,
        String title,
        LocalDate transactionDate,
        LocalDate bookingDate,
        LocalDate entryDate,
        StatementStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
