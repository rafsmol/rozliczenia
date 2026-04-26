package com.rozliczenia.infrastructure;

import com.rozliczenia.domain.StatementStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Brak @OneToMany do StatementItemEntity — pozycje ładowane przez osobne repo query (ADR-002).
 */
@Entity
@Table(name = "bank_statements")
class BankStatementEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "statement_date", nullable = false)
    private LocalDate statementDate;

    @Column(name = "statement_number", nullable = false, length = 50)
    private String statementNumber;

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(nullable = false, length = 34)
    private String iban;

    @Column(name = "balance_opening", nullable = false, precision = 19, scale = 4)
    private BigDecimal balanceOpening;

    @Column(name = "balance_closing", nullable = false, precision = 19, scale = 4)
    private BigDecimal balanceClosing;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 1)
    private StatementStatus status;

    protected BankStatementEntity() {
    }

    BankStatementEntity(LocalDate statementDate, String statementNumber, String currency,
                        String iban, BigDecimal balanceOpening, BigDecimal balanceClosing,
                        String notes, StatementStatus status) {
        this.statementDate = statementDate;
        this.statementNumber = statementNumber;
        this.currency = currency;
        this.iban = iban;
        this.balanceOpening = balanceOpening;
        this.balanceClosing = balanceClosing;
        this.notes = notes;
        this.status = status;
    }

    Long getId() {
        return id;
    }

    LocalDate getStatementDate() {
        return statementDate;
    }

    void setStatementDate(LocalDate statementDate) {
        this.statementDate = statementDate;
    }

    String getStatementNumber() {
        return statementNumber;
    }

    void setStatementNumber(String statementNumber) {
        this.statementNumber = statementNumber;
    }

    String getCurrency() {
        return currency;
    }

    void setCurrency(String currency) {
        this.currency = currency;
    }

    String getIban() {
        return iban;
    }

    void setIban(String iban) {
        this.iban = iban;
    }

    BigDecimal getBalanceOpening() {
        return balanceOpening;
    }

    void setBalanceOpening(BigDecimal balanceOpening) {
        this.balanceOpening = balanceOpening;
    }

    BigDecimal getBalanceClosing() {
        return balanceClosing;
    }

    void setBalanceClosing(BigDecimal balanceClosing) {
        this.balanceClosing = balanceClosing;
    }

    String getNotes() {
        return notes;
    }

    void setNotes(String notes) {
        this.notes = notes;
    }

    StatementStatus getStatus() {
        return status;
    }

    void setStatus(StatementStatus status) {
        this.status = status;
    }
}
