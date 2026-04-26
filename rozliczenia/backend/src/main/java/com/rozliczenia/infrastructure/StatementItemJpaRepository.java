package com.rozliczenia.infrastructure;

import com.rozliczenia.domain.StatementStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

interface StatementItemJpaRepository extends JpaRepository<StatementItemEntity, Long> {

    List<StatementItemEntity> findByStatementId(Long statementId);

    @Modifying
    @Query("UPDATE StatementItemEntity i SET i.status = :status WHERE i.statement.id = :statementId")
    void updateStatusForStatement(@Param("statementId") Long statementId, @Param("status") StatementStatus status);

    @Modifying
    @Query("UPDATE StatementItemEntity i SET i.bookingDate = :bookingDate WHERE i.statement.id = :statementId")
    void setBookingDateForStatement(@Param("statementId") Long statementId, @Param("bookingDate") LocalDate bookingDate);
}
