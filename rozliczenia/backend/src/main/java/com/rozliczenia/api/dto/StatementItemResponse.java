package com.rozliczenia.api.dto;

import com.rozliczenia.domain.ItemType;
import com.rozliczenia.domain.StatementItem;
import com.rozliczenia.domain.StatementStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record StatementItemResponse(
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
    public static StatementItemResponse from(StatementItem item) {
        return new StatementItemResponse(
                item.id(), item.statementId(), item.contractorId(), item.contractorName(),
                item.itemNumber(), item.type(), item.amount(), item.title(),
                item.transactionDate(), item.bookingDate(), item.entryDate(),
                item.status(), item.createdAt(), item.updatedAt()
        );
    }
}
