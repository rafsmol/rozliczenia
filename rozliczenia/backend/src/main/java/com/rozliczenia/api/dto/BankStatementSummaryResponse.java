package com.rozliczenia.api.dto;

import com.rozliczenia.domain.BankStatement;
import com.rozliczenia.domain.StatementStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * Odpowiedź dla GET /api/v1/bank-statements (lista) — bez pozycji, tylko nagłówek.
 */
public record BankStatementSummaryResponse(
        Long id,
        LocalDate statementDate,
        String statementNumber,
        String currency,
        String iban,
        BigDecimal balanceOpening,
        BigDecimal balanceClosing,
        String notes,
        StatementStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static BankStatementSummaryResponse from(BankStatement statement) {
        return new BankStatementSummaryResponse(
                statement.id(), statement.statementDate(), statement.statementNumber(),
                statement.currency(), statement.iban(), statement.balanceOpening(),
                statement.balanceClosing(), statement.notes(), statement.status(),
                statement.createdAt(), statement.updatedAt()
        );
    }
}
