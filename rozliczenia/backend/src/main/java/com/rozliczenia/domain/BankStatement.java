package com.rozliczenia.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * Domenowy model wyciągu bankowego.
 * Logika biznesowa zmiany statusu żyje tutaj, nie w serwisie.
 */
public record BankStatement(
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

    /**
     * Zatwierdza wyciąg. Dozwolone wyłącznie ze statusu W.
     */
    public BankStatement approve() {
        if (status != StatementStatus.W) {
            throw new InvalidStatementStatusException(
                    "Zatwierdzenie wyciągu jest możliwe tylko ze statusu W, aktualny status: " + status);
        }
        return new BankStatement(id, statementDate, statementNumber, currency, iban,
                balanceOpening, balanceClosing, notes, StatementStatus.Z, createdAt, updatedAt);
    }

    /**
     * Anuluje wyciąg. Dozwolone wyłącznie ze statusu W.
     */
    public BankStatement cancel() {
        if (status != StatementStatus.W) {
            throw new InvalidStatementStatusException(
                    "Anulowanie wyciągu jest możliwe tylko ze statusu W, aktualny status: " + status);
        }
        return new BankStatement(id, statementDate, statementNumber, currency, iban,
                balanceOpening, balanceClosing, notes, StatementStatus.X, createdAt, updatedAt);
    }
}
