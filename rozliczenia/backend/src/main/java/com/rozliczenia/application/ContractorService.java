package com.rozliczenia.application;

import com.rozliczenia.domain.Contractor;
import com.rozliczenia.domain.ContractorNotFoundException;
import com.rozliczenia.domain.ContractorPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ContractorService {

    private static final Logger log = LoggerFactory.getLogger(ContractorService.class);

    private final ContractorPort contractorPort;

    public ContractorService(ContractorPort contractorPort) {
        this.contractorPort = contractorPort;
    }

    @Transactional
    public Contractor create(String name) {
        log.debug("Tworzenie kontrahenta: {}", name);
        Contractor contractor = new Contractor(null, name, null, null);
        return contractorPort.save(contractor);
    }

    @Transactional(readOnly = true)
    public List<Contractor> findAll() {
        return contractorPort.findAll();
    }

    @Transactional(readOnly = true)
    public Contractor findById(Long id) {
        return contractorPort.findById(id)
                .orElseThrow(() -> new ContractorNotFoundException(id));
    }
}
