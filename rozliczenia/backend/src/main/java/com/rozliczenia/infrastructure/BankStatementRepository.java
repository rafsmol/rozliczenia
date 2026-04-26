package com.rozliczenia.infrastructure;

import com.rozliczenia.domain.BankStatement;
import com.rozliczenia.domain.BankStatementPort;
import com.rozliczenia.domain.BankStatementPort.BankStatementFilter;
import com.rozliczenia.domain.StatementStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class BankStatementRepository implements BankStatementPort {

    private final BankStatementJpaRepository jpaRepository;

    public BankStatementRepository(BankStatementJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public BankStatement save(BankStatement statement) {
        BankStatementEntity entity;
        if (statement.id() != null) {
            entity = jpaRepository.findById(statement.id())
                    .orElseGet(BankStatementEntity::new);
            entity.setStatementDate(statement.statementDate());
            entity.setStatementNumber(statement.statementNumber());
            entity.setCurrency(statement.currency());
            entity.setIban(statement.iban());
            entity.setBalanceOpening(statement.balanceOpening());
            entity.setBalanceClosing(statement.balanceClosing());
            entity.setNotes(statement.notes());
            entity.setStatus(statement.status());
        } else {
            entity = new BankStatementEntity(
                    statement.statementDate(), statement.statementNumber(),
                    statement.currency(), statement.iban(),
                    statement.balanceOpening(), statement.balanceClosing(),
                    statement.notes(), statement.status()
            );
        }
        BankStatementEntity saved = jpaRepository.save(entity);
        return toStatement(saved);
    }

    @Override
    public Optional<BankStatement> findById(Long id) {
        return jpaRepository.findById(id).map(this::toStatement);
    }

    @Override
    public List<BankStatement> findAll(BankStatementFilter filter, int page, int size, String sort) {
        Pageable pageable = PageRequest.of(page, size, parseSort(sort));
        return jpaRepository.findAll(buildSpec(filter), pageable)
                .stream().map(this::toStatement).toList();
    }

    @Override
    public long count(BankStatementFilter filter) {
        return jpaRepository.count(buildSpec(filter));
    }

    private Specification<BankStatementEntity> buildSpec(BankStatementFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter.iban() != null && !filter.iban().isBlank()) {
                predicates.add(cb.equal(root.get("iban"), filter.iban()));
            }
            if (filter.statementNumber() != null && !filter.statementNumber().isBlank()) {
                predicates.add(cb.equal(root.get("statementNumber"), filter.statementNumber()));
            }
            if (filter.statementDateFrom() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("statementDate"), filter.statementDateFrom()));
            }
            if (filter.statementDateTo() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("statementDate"), filter.statementDateTo()));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    @Override
    public void updateStatus(Long id, StatementStatus status) {
        jpaRepository.updateStatus(id, status);
    }

    @Override
    public Optional<BigDecimal> findLatestClosingBalanceByIban(String iban) {
        return jpaRepository.findLatestClosingBalanceByIban(iban);
    }

    @Override
    public boolean hasPendingStatementForIban(String iban) {
        return jpaRepository.existsByIbanAndStatus(iban, StatementStatus.W);
    }

    @Override
    public void updateBalanceClosing(Long id, BigDecimal balance) {
        jpaRepository.updateBalanceClosing(id, balance);
    }

    private BankStatement toStatement(BankStatementEntity e) {
        return new BankStatement(
                e.getId(), e.getStatementDate(), e.getStatementNumber(),
                e.getCurrency(), e.getIban(), e.getBalanceOpening(), e.getBalanceClosing(),
                e.getNotes(), e.getStatus(), e.getCreatedAt(), e.getUpdatedAt()
        );
    }

    private Sort parseSort(String sort) {
        // format: "field,direction" np. "statementDate,desc"
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Direction.DESC, "statementDate");
        }
        String[] parts = sort.split(",");
        String field = parts[0].trim();
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim())
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(direction, field);
    }
}
