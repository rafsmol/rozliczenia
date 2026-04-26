package com.rozliczenia.infrastructure;

import com.rozliczenia.domain.ItemType;
import com.rozliczenia.domain.StatementStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "statement_items")
class StatementItemEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "statement_id", nullable = false)
    private BankStatementEntity statement;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contractor_id", nullable = false)
    private ContractorEntity contractor;

    @Column(name = "item_number", nullable = false)
    private int itemNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 1)
    private ItemType type;

    @Column(nullable = false, precision = 19, scale = 4)
    private BigDecimal amount;

    @Column(nullable = false, length = 500)
    private String title;

    @Column(name = "transaction_date", nullable = false)
    private LocalDate transactionDate;

    @Column(name = "booking_date")
    private LocalDate bookingDate;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 1)
    private StatementStatus status;

    protected StatementItemEntity() {
    }

    StatementItemEntity(BankStatementEntity statement, ContractorEntity contractor,
                        int itemNumber, ItemType type, BigDecimal amount, String title,
                        LocalDate transactionDate, LocalDate bookingDate, LocalDate entryDate,
                        StatementStatus status) {
        this.statement = statement;
        this.contractor = contractor;
        this.itemNumber = itemNumber;
        this.type = type;
        this.amount = amount;
        this.title = title;
        this.transactionDate = transactionDate;
        this.bookingDate = bookingDate;
        this.entryDate = entryDate;
        this.status = status;
    }

    Long getId() {
        return id;
    }

    BankStatementEntity getStatement() {
        return statement;
    }

    ContractorEntity getContractor() {
        return contractor;
    }

    int getItemNumber() {
        return itemNumber;
    }

    void setItemNumber(int itemNumber) {
        this.itemNumber = itemNumber;
    }

    ItemType getType() {
        return type;
    }

    void setType(ItemType type) {
        this.type = type;
    }

    BigDecimal getAmount() {
        return amount;
    }

    void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    String getTitle() {
        return title;
    }

    void setTitle(String title) {
        this.title = title;
    }

    LocalDate getTransactionDate() {
        return transactionDate;
    }

    void setTransactionDate(LocalDate transactionDate) {
        this.transactionDate = transactionDate;
    }

    LocalDate getBookingDate() {
        return bookingDate;
    }

    void setBookingDate(LocalDate bookingDate) {
        this.bookingDate = bookingDate;
    }

    LocalDate getEntryDate() {
        return entryDate;
    }

    void setEntryDate(LocalDate entryDate) {
        this.entryDate = entryDate;
    }

    StatementStatus getStatus() {
        return status;
    }

    void setStatus(StatementStatus status) {
        this.status = status;
    }

    void setContractor(ContractorEntity contractor) {
        this.contractor = contractor;
    }
}
