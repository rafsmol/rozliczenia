package com.rozliczenia.domain;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DisplayName("BankStatement — testy jednostkowe logiki domenowej")
class BankStatementTest {

    private static BankStatement statement(StatementStatus status) {
        return new BankStatement(
                1L, LocalDate.of(2024, 1, 15), "WYC/2024/001",
                "PLN", "PL61109010140000071219812874",
                new BigDecimal("1000.00"), new BigDecimal("1500.00"),
                null, status, null, null
        );
    }

    @Test
    @DisplayName("approve() ze statusu W zwraca wyciąg ze statusem Z")
    void approve_fromW_returnsStatementWithStatusZ() {
        BankStatement result = statement(StatementStatus.W).approve();
        assertThat(result.status()).isEqualTo(StatementStatus.Z);
    }

    @Test
    @DisplayName("cancel() ze statusu W zwraca wyciąg ze statusem X")
    void cancel_fromW_returnsStatementWithStatusX() {
        BankStatement result = statement(StatementStatus.W).cancel();
        assertThat(result.status()).isEqualTo(StatementStatus.X);
    }

    @Test
    @DisplayName("approve() ze statusu W zachowuje pozostałe pola niezmienione")
    void approve_fromW_preservesOtherFields() {
        BankStatement original = statement(StatementStatus.W);
        BankStatement result = original.approve();
        assertThat(result.id()).isEqualTo(original.id());
        assertThat(result.statementNumber()).isEqualTo(original.statementNumber());
        assertThat(result.iban()).isEqualTo(original.iban());
        assertThat(result.balanceOpening()).isEqualByComparingTo(original.balanceOpening());
    }

    @Test
    @DisplayName("approve() ze statusu Z rzuca InvalidStatementStatusException")
    void approve_fromZ_throwsInvalidStatementStatusException() {
        assertThatThrownBy(() -> statement(StatementStatus.Z).approve())
                .isInstanceOf(InvalidStatementStatusException.class)
                .hasMessageContaining("W")
                .hasMessageContaining("Z");
    }

    @Test
    @DisplayName("approve() ze statusu X rzuca InvalidStatementStatusException")
    void approve_fromX_throwsInvalidStatementStatusException() {
        assertThatThrownBy(() -> statement(StatementStatus.X).approve())
                .isInstanceOf(InvalidStatementStatusException.class)
                .hasMessageContaining("W")
                .hasMessageContaining("X");
    }

    @Test
    @DisplayName("cancel() ze statusu Z rzuca InvalidStatementStatusException")
    void cancel_fromZ_throwsInvalidStatementStatusException() {
        assertThatThrownBy(() -> statement(StatementStatus.Z).cancel())
                .isInstanceOf(InvalidStatementStatusException.class)
                .hasMessageContaining("W")
                .hasMessageContaining("Z");
    }

    @Test
    @DisplayName("cancel() ze statusu X rzuca InvalidStatementStatusException")
    void cancel_fromX_throwsInvalidStatementStatusException() {
        assertThatThrownBy(() -> statement(StatementStatus.X).cancel())
                .isInstanceOf(InvalidStatementStatusException.class)
                .hasMessageContaining("W")
                .hasMessageContaining("X");
    }
}
