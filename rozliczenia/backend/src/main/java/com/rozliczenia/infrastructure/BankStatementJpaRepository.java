package com.rozliczenia.infrastructure;

import com.rozliczenia.domain.StatementStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Optional;

interface BankStatementJpaRepository extends JpaRepository<BankStatementEntity, Long>,
        JpaSpecificationExecutor<BankStatementEntity> {

    @Modifying
    @Query("UPDATE BankStatementEntity e SET e.status = :status WHERE e.id = :id")
    void updateStatus(@Param("id") Long id, @Param("status") StatementStatus status);

    @Query("SELECT e.balanceClosing FROM BankStatementEntity e WHERE e.iban = :iban AND e.status = 'Z' ORDER BY e.statementDate DESC, e.id DESC LIMIT 1")
    Optional<BigDecimal> findLatestClosingBalanceByIban(@Param("iban") String iban);

    boolean existsByIbanAndStatus(String iban, StatementStatus status);

    @Modifying
    @Query("UPDATE BankStatementEntity e SET e.balanceClosing = :balance WHERE e.id = :id")
    void updateBalanceClosing(@Param("id") Long id, @Param("balance") BigDecimal balance);
}
