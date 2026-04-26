package com.rozliczenia.domain;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface StatementItemPort {

    StatementItem save(StatementItem item);

    Optional<StatementItem> findById(Long id);

    List<StatementItem> findByStatementId(Long statementId);

    void deleteById(Long id);

    void updateStatusForStatement(Long statementId, StatementStatus status);

    void setBookingDateForStatement(Long statementId, LocalDate bookingDate);
}
