package com.rozliczenia.infrastructure;

import com.rozliczenia.domain.Contractor;
import com.rozliczenia.domain.ContractorPort;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class ContractorRepository implements ContractorPort {

    private final ContractorJpaRepository jpaRepository;

    public ContractorRepository(ContractorJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public Contractor save(Contractor contractor) {
        ContractorEntity entity;
        if (contractor.id() != null) {
            entity = jpaRepository.findById(contractor.id())
                    .orElseGet(ContractorEntity::new);
            entity.setName(contractor.name());
        } else {
            entity = new ContractorEntity(contractor.name());
        }
        ContractorEntity saved = jpaRepository.save(entity);
        return toContractor(saved);
    }

    @Override
    public Optional<Contractor> findById(Long id) {
        return jpaRepository.findById(id).map(this::toContractor);
    }

    @Override
    public List<Contractor> findAll() {
        return jpaRepository.findAll().stream().map(this::toContractor).toList();
    }

    private Contractor toContractor(ContractorEntity e) {
        return new Contractor(e.getId(), e.getName(), e.getCreatedAt(), e.getUpdatedAt());
    }
}
