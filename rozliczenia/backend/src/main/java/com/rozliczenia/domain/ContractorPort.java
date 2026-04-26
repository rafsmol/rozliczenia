package com.rozliczenia.domain;

import java.util.List;
import java.util.Optional;

public interface ContractorPort {

    Contractor save(Contractor contractor);

    Optional<Contractor> findById(Long id);

    List<Contractor> findAll();
}
