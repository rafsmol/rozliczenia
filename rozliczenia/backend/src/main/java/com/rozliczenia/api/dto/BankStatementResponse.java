package com.rozliczenia.api.dto;

import com.rozliczenia.domain.BankStatement;
import com.rozliczenia.domain.StatementItem;
import com.rozliczenia.domain.StatementStatus;
import com.rozliczenia.domain.ItemType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

/**
 * Odpowiedź dla GET /api/v1/bank-statements/{id} — nagłówek + sumy + lista pozycji.
 */
public record BankStatementResponse(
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
        OffsetDateTime updatedAt,
        long depositCount,
        BigDecimal depositTotal,
        long withdrawalCount,
        BigDecimal withdrawalTotal,
        long itemCount,
        List<StatementItemResponse> items
) {
    public static BankStatementResponse from(BankStatement statement, List<StatementItem> items) {
        long depositCount = items.stream().filter(i -> i.type() == ItemType.W).count();
        BigDecimal depositTotal = items.stream()
                .filter(i -> i.type() == ItemType.W)
                .map(StatementItem::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long withdrawalCount = items.stream().filter(i -> i.type() == ItemType.Y).count();
        BigDecimal withdrawalTotal = items.stream()
                .filter(i -> i.type() == ItemType.Y)
                .map(StatementItem::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new BankStatementResponse(
                statement.id(), statement.statementDate(), statement.statementNumber(),
                statement.currency(), statement.iban(), statement.balanceOpening(),
                statement.balanceClosing(), statement.notes(), statement.status(),
                statement.createdAt(), statement.updatedAt(),
                depositCount, depositTotal,
                withdrawalCount, withdrawalTotal,
                items.size(),
                items.stream().map(StatementItemResponse::from).toList()
        );
    }
}
