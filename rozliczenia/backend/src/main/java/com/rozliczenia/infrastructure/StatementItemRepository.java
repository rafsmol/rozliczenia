package com.rozliczenia.infrastructure;

import com.rozliczenia.domain.StatementItem;
import com.rozliczenia.domain.StatementItemPort;
import com.rozliczenia.domain.StatementStatus;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public class StatementItemRepository implements StatementItemPort {

    private final StatementItemJpaRepository jpaRepository;
    private final BankStatementJpaRepository statementJpaRepository;
    private final ContractorJpaRepository contractorJpaRepository;

    public StatementItemRepository(StatementItemJpaRepository jpaRepository,
                                   BankStatementJpaRepository statementJpaRepository,
                                   ContractorJpaRepository contractorJpaRepository) {
        this.jpaRepository = jpaRepository;
        this.statementJpaRepository = statementJpaRepository;
        this.contractorJpaRepository = contractorJpaRepository;
    }

    @Override
    public StatementItem save(StatementItem item) {
        BankStatementEntity statement = statementJpaRepository.getReferenceById(item.statementId());
        ContractorEntity contractor = contractorJpaRepository.getReferenceById(item.contractorId());

        StatementItemEntity entity;
        if (item.id() != null) {
            entity = jpaRepository.findById(item.id()).orElseGet(StatementItemEntity::new);
            entity.setItemNumber(item.itemNumber());
            entity.setType(item.type());
            entity.setAmount(item.amount());
            entity.setTitle(item.title());
            entity.setTransactionDate(item.transactionDate());
            entity.setBookingDate(item.bookingDate());
            entity.setEntryDate(item.entryDate());
            entity.setStatus(item.status());
            entity.setContractor(contractor);
        } else {
            entity = new StatementItemEntity(
                    statement, contractor, item.itemNumber(), item.type(),
                    item.amount(), item.title(), item.transactionDate(),
                    item.bookingDate(), item.entryDate(), item.status()
            );
        }
        StatementItemEntity saved = jpaRepository.save(entity);
        return toItem(saved);
    }

    @Override
    public Optional<StatementItem> findById(Long id) {
        return jpaRepository.findById(id).map(this::toItem);
    }

    @Override
    public List<StatementItem> findByStatementId(Long statementId) {
        return jpaRepository.findByStatementId(statementId).stream().map(this::toItem).toList();
    }

    @Override
    public void deleteById(Long id) {
        jpaRepository.deleteById(id);
    }

    @Override
    public void updateStatusForStatement(Long statementId, StatementStatus status) {
        jpaRepository.updateStatusForStatement(statementId, status);
    }

    @Override
    @Transactional
    public void setBookingDateForStatement(Long statementId, LocalDate bookingDate) {
        jpaRepository.setBookingDateForStatement(statementId, bookingDate);
    }

    private StatementItem toItem(StatementItemEntity e) {
        return new StatementItem(
                e.getId(),
                e.getStatement().getId(),
                e.getContractor().getId(),
                e.getContractor().getName(),
                e.getItemNumber(),
                e.getType(),
                e.getAmount(),
                e.getTitle(),
                e.getTransactionDate(),
                e.getBookingDate(),
                e.getEntryDate(),
                e.getStatus(),
                e.getCreatedAt(),
                e.getUpdatedAt()
        );
    }
}
