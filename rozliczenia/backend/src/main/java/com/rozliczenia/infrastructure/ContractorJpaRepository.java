package com.rozliczenia.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

interface ContractorJpaRepository extends JpaRepository<ContractorEntity, Long> {
}
