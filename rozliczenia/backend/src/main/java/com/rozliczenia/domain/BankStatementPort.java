package com.rozliczenia.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BankStatementPort {

    BankStatement save(BankStatement statement);

    Optional<BankStatement> findById(Long id);

    List<BankStatement> findAll(BankStatementFilter filter, int page, int size, String sort);

    long count(BankStatementFilter filter);

    void updateStatus(Long id, StatementStatus status);

    Optional<BigDecimal> findLatestClosingBalanceByIban(String iban);

    boolean hasPendingStatementForIban(String iban);

    void updateBalanceClosing(Long id, BigDecimal balance);

    record BankStatementFilter(
            String iban,
            String statementNumber,
            LocalDate statementDateFrom,
            LocalDate statementDateTo
    ) {
    }
}
