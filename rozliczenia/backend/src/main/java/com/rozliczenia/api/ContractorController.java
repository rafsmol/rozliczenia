package com.rozliczenia.api;

import com.rozliczenia.api.dto.ContractorResponse;
import com.rozliczenia.api.dto.CreateContractorRequest;
import com.rozliczenia.application.ContractorService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/v1/contractors")
public class ContractorController {

    private static final Logger log = LoggerFactory.getLogger(ContractorController.class);

    private final ContractorService contractorService;

    public ContractorController(ContractorService contractorService) {
        this.contractorService = contractorService;
    }

    @PostMapping
    public ResponseEntity<ContractorResponse> create(@Valid @RequestBody CreateContractorRequest request) {
        log.info("POST /api/v1/contractors name={}", request.name());
        var contractor = contractorService.create(request.name());
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(contractor.id()).toUri();
        return ResponseEntity.created(location).body(ContractorResponse.from(contractor));
    }

    @GetMapping
    public ResponseEntity<List<ContractorResponse>> findAll() {
        log.info("GET /api/v1/contractors");
        List<ContractorResponse> result = contractorService.findAll().stream()
                .map(ContractorResponse::from)
                .toList();
        return ResponseEntity.ok(result);
    }
}
