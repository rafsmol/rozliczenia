package com.rozliczenia.api;

import com.rozliczenia.api.dto.BankStatementResponse;
import com.rozliczenia.api.dto.BankStatementSummaryResponse;
import com.rozliczenia.api.dto.CreateBankStatementRequest;
import com.rozliczenia.api.dto.CreateStatementItemRequest;
import com.rozliczenia.api.dto.PageResponse;
import com.rozliczenia.api.dto.StatementItemResponse;
import com.rozliczenia.api.dto.UpdateBankStatementRequest;
import com.rozliczenia.api.dto.UpdateStatementItemRequest;
import com.rozliczenia.application.BankStatementService;
import com.rozliczenia.domain.BankStatement;
import com.rozliczenia.domain.BankStatementPort.BankStatementFilter;
import com.rozliczenia.domain.StatementItem;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/bank-statements")
public class BankStatementController {

    private static final Logger log = LoggerFactory.getLogger(BankStatementController.class);

    private final BankStatementService bankStatementService;

    public BankStatementController(BankStatementService bankStatementService) {
        this.bankStatementService = bankStatementService;
    }

    @GetMapping("/suggested-opening-balance")
    public ResponseEntity<Map<String, Object>> suggestedOpeningBalance(
            @RequestParam String iban) {
        log.info("GET /api/v1/bank-statements/suggested-opening-balance iban={}", iban);
        BankStatementService.IbanStatus status = bankStatementService.ibanStatus(iban);
        Map<String, Object> body = Map.of(
                "suggestedOpeningBalance", status.suggestedOpeningBalance(),
                "hasPendingStatement", status.hasPendingStatement()
        );
        return ResponseEntity.ok(body);
    }

    @PostMapping
    public ResponseEntity<BankStatementSummaryResponse> create(
            @Valid @RequestBody CreateBankStatementRequest request) {
        log.info("POST /api/v1/bank-statements number={}", request.statementNumber());
        BankStatement statement = bankStatementService.create(
                request.statementDate(), request.statementNumber(), request.currency(),
                request.iban(), request.balanceOpening(), request.notes()
        );
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(statement.id()).toUri();
        return ResponseEntity.created(location).body(BankStatementSummaryResponse.from(statement));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BankStatementResponse> findById(@PathVariable Long id) {
        log.info("GET /api/v1/bank-statements/{}", id);
        BankStatement statement = bankStatementService.findById(id);
        List<StatementItem> items = bankStatementService.findItems(id);
        return ResponseEntity.ok(BankStatementResponse.from(statement, items));
    }

    @GetMapping
    public ResponseEntity<PageResponse<BankStatementSummaryResponse>> findAll(
            @RequestParam(required = false) String iban,
            @RequestParam(required = false) String statementNumber,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate statementDateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate statementDateTo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "statementDate,desc") String sort) {
        log.info("GET /api/v1/bank-statements page={} size={}", page, size);
        BankStatementFilter filter = new BankStatementFilter(iban, statementNumber, statementDateFrom, statementDateTo);
        List<BankStatement> statements = bankStatementService.findAll(filter, page, size, sort);
        long total = bankStatementService.count(filter);
        List<BankStatementSummaryResponse> content = statements.stream()
                .map(BankStatementSummaryResponse::from)
                .toList();
        return ResponseEntity.ok(PageResponse.of(content, page, size, total));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BankStatementSummaryResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBankStatementRequest request) {
        log.info("PUT /api/v1/bank-statements/{}", id);
        BankStatement updated = bankStatementService.update(
                id, request.statementDate(), request.statementNumber(), request.currency(),
                request.iban(), request.balanceOpening(), request.notes()
        );
        return ResponseEntity.ok(BankStatementSummaryResponse.from(updated));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<BankStatementSummaryResponse> approve(@PathVariable Long id) {
        log.info("POST /api/v1/bank-statements/{}/approve", id);
        BankStatement approved = bankStatementService.approve(id);
        return ResponseEntity.ok(BankStatementSummaryResponse.from(approved));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<BankStatementSummaryResponse> cancel(@PathVariable Long id) {
        log.info("POST /api/v1/bank-statements/{}/cancel", id);
        BankStatement cancelled = bankStatementService.cancel(id);
        return ResponseEntity.ok(BankStatementSummaryResponse.from(cancelled));
    }

    @PostMapping("/{id}/items")
    public ResponseEntity<StatementItemResponse> addItem(
            @PathVariable Long id,
            @Valid @RequestBody CreateStatementItemRequest request) {
        log.info("POST /api/v1/bank-statements/{}/items", id);
        StatementItem item = bankStatementService.addItem(
                id, request.contractorId(), request.itemNumber(), request.type(),
                request.amount(), request.title(), request.transactionDate(),
                request.entryDate()
        );
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{itemId}").buildAndExpand(item.id()).toUri();
        return ResponseEntity.created(location).body(StatementItemResponse.from(item));
    }

    @GetMapping("/{id}/items")
    public ResponseEntity<List<StatementItemResponse>> findItems(@PathVariable Long id) {
        log.info("GET /api/v1/bank-statements/{}/items", id);
        List<StatementItemResponse> items = bankStatementService.findItems(id).stream()
                .map(StatementItemResponse::from)
                .toList();
        return ResponseEntity.ok(items);
    }

    @PutMapping("/{id}/items/{itemId}")
    public ResponseEntity<StatementItemResponse> updateItem(
            @PathVariable Long id,
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateStatementItemRequest request) {
        log.info("PUT /api/v1/bank-statements/{}/items/{}", id, itemId);
        StatementItem updated = bankStatementService.updateItem(
                id, itemId, request.contractorId(), request.itemNumber(), request.type(),
                request.amount(), request.title(), request.transactionDate(),
                request.entryDate()
        );
        return ResponseEntity.ok(StatementItemResponse.from(updated));
    }

    @DeleteMapping("/{id}/items/{itemId}")
    public ResponseEntity<Void> deleteItem(
            @PathVariable Long id,
            @PathVariable Long itemId) {
        log.info("DELETE /api/v1/bank-statements/{}/items/{}", id, itemId);
        bankStatementService.deleteItem(id, itemId);
        return ResponseEntity.noContent().build();
    }
}
