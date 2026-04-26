package com.rozliczenia.application;

import com.rozliczenia.domain.BankStatement;
import com.rozliczenia.domain.BankStatementPort;
import com.rozliczenia.domain.BankStatementPort.BankStatementFilter;
import com.rozliczenia.domain.ContractorNotFoundException;
import com.rozliczenia.domain.ContractorPort;
import com.rozliczenia.domain.InvalidStatementStatusException;
import com.rozliczenia.domain.ItemType;
import com.rozliczenia.domain.StatementItem;
import com.rozliczenia.domain.StatementItemPort;
import com.rozliczenia.domain.PendingStatementExistsException;
import com.rozliczenia.domain.StatementItemNotFoundException;
import com.rozliczenia.domain.StatementNotFoundException;
import com.rozliczenia.domain.StatementStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class BankStatementService {

    private static final Logger log = LoggerFactory.getLogger(BankStatementService.class);

    private final BankStatementPort bankStatementPort;
    private final StatementItemPort statementItemPort;
    private final ContractorPort contractorPort;

    public BankStatementService(BankStatementPort bankStatementPort,
                                StatementItemPort statementItemPort,
                                ContractorPort contractorPort) {
        this.bankStatementPort = bankStatementPort;
        this.statementItemPort = statementItemPort;
        this.contractorPort = contractorPort;
    }

    public record IbanStatus(BigDecimal suggestedOpeningBalance, boolean hasPendingStatement) {}

    @Transactional
    public BankStatement create(LocalDate statementDate, String statementNumber, String currency,
                                String iban, BigDecimal balanceOpening, String notes) {
        log.debug("Tworzenie wyciągu bankowego: {}", statementNumber);
        if (bankStatementPort.hasPendingStatementForIban(iban)) {
            throw new PendingStatementExistsException(iban);
        }
        BankStatement statement = new BankStatement(
                null, statementDate, statementNumber, currency, iban,
                balanceOpening, balanceOpening, notes, StatementStatus.W, null, null
        );
        return bankStatementPort.save(statement);
    }

    @Transactional(readOnly = true)
    public BankStatement findById(Long id) {
        return bankStatementPort.findById(id)
                .orElseThrow(() -> new StatementNotFoundException(id));
    }

    @Transactional(readOnly = true)
    public List<BankStatement> findAll(BankStatementFilter filter, int page, int size, String sort) {
        return bankStatementPort.findAll(filter, page, size, sort);
    }

    @Transactional(readOnly = true)
    public long count(BankStatementFilter filter) {
        return bankStatementPort.count(filter);
    }

    @Transactional
    public BankStatement update(Long id, LocalDate statementDate, String statementNumber,
                                String currency, String iban, BigDecimal balanceOpening,
                                String notes) {
        BankStatement existing = bankStatementPort.findById(id)
                .orElseThrow(() -> new StatementNotFoundException(id));
        if (existing.status() != StatementStatus.W) {
            throw new InvalidStatementStatusException(
                    "Edycja wyciągu jest możliwa tylko ze statusu W, aktualny status: " + existing.status());
        }
        BigDecimal newClosing = recalculateClosing(balanceOpening, statementItemPort.findByStatementId(id));
        BankStatement updated = new BankStatement(
                id, statementDate, statementNumber, currency, iban,
                balanceOpening, newClosing, notes, existing.status(),
                existing.createdAt(), existing.updatedAt()
        );
        return bankStatementPort.save(updated);
    }

    @Transactional
    public BankStatement approve(Long id) {
        log.debug("Zatwierdzanie wyciągu id={}", id);
        BankStatement statement = bankStatementPort.findById(id)
                .orElseThrow(() -> new StatementNotFoundException(id));
        BankStatement approved = statement.approve();
        bankStatementPort.updateStatus(id, approved.status());
        statementItemPort.updateStatusForStatement(id, approved.status());
        statementItemPort.setBookingDateForStatement(id, LocalDate.now());
        return approved;
    }

    @Transactional
    public BankStatement cancel(Long id) {
        log.debug("Anulowanie wyciągu id={}", id);
        BankStatement statement = bankStatementPort.findById(id)
                .orElseThrow(() -> new StatementNotFoundException(id));
        BankStatement cancelled = statement.cancel();
        bankStatementPort.updateStatus(id, cancelled.status());
        statementItemPort.updateStatusForStatement(id, cancelled.status());
        return cancelled;
    }

    @Transactional
    public StatementItem addItem(Long statementId, Long contractorId, int itemNumber,
                                 ItemType type, BigDecimal amount, String title,
                                 LocalDate transactionDate, LocalDate entryDate) {
        BankStatement statement = bankStatementPort.findById(statementId)
                .orElseThrow(() -> new StatementNotFoundException(statementId));
        if (statement.status() != StatementStatus.W) {
            throw new InvalidStatementStatusException(
                    "Dodawanie pozycji jest możliwe tylko do wyciągu ze statusem W, aktualny status: " + statement.status());
        }
        contractorPort.findById(contractorId)
                .orElseThrow(() -> new ContractorNotFoundException(contractorId));

        StatementItem item = new StatementItem(
                null, statementId, contractorId, null, itemNumber, type,
                amount, title, transactionDate, null, entryDate,
                StatementStatus.W, null, null
        );
        StatementItem saved = statementItemPort.save(item);
        recalculateAndSaveClosingBalance(statementId);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<StatementItem> findItems(Long statementId) {
        bankStatementPort.findById(statementId)
                .orElseThrow(() -> new StatementNotFoundException(statementId));
        return statementItemPort.findByStatementId(statementId);
    }

    @Transactional
    public StatementItem updateItem(Long statementId, Long itemId, Long contractorId,
                                    int itemNumber, ItemType type, BigDecimal amount, String title,
                                    LocalDate transactionDate, LocalDate entryDate) {
        BankStatement statement = bankStatementPort.findById(statementId)
                .orElseThrow(() -> new StatementNotFoundException(statementId));
        if (statement.status() != StatementStatus.W) {
            throw new InvalidStatementStatusException(
                    "Edycja pozycji jest możliwa tylko dla wyciągu ze statusem W, aktualny status: " + statement.status());
        }
        StatementItem existing = statementItemPort.findById(itemId)
                .orElseThrow(() -> new StatementItemNotFoundException(itemId));
        contractorPort.findById(contractorId)
                .orElseThrow(() -> new ContractorNotFoundException(contractorId));

        StatementItem updated = new StatementItem(
                itemId, statementId, contractorId, null, itemNumber, type,
                amount, title, transactionDate, existing.bookingDate(), entryDate,
                existing.status(), existing.createdAt(), existing.updatedAt()
        );
        StatementItem saved = statementItemPort.save(updated);
        recalculateAndSaveClosingBalance(statementId);
        return saved;
    }

    @Transactional
    public void deleteItem(Long statementId, Long itemId) {
        BankStatement statement = bankStatementPort.findById(statementId)
                .orElseThrow(() -> new StatementNotFoundException(statementId));
        if (statement.status() != StatementStatus.W) {
            throw new InvalidStatementStatusException(
                    "Usuwanie pozycji jest możliwe tylko dla wyciągu ze statusem W, aktualny status: " + statement.status());
        }
        statementItemPort.deleteById(itemId);
        recalculateAndSaveClosingBalance(statementId);
    }

    public IbanStatus ibanStatus(String iban) {
        BigDecimal suggested = bankStatementPort.findLatestClosingBalanceByIban(iban)
                .orElse(BigDecimal.ZERO);
        boolean hasPending = bankStatementPort.hasPendingStatementForIban(iban);
        return new IbanStatus(suggested, hasPending);
    }

    private void recalculateAndSaveClosingBalance(Long statementId) {
        BankStatement statement = bankStatementPort.findById(statementId)
                .orElseThrow(() -> new StatementNotFoundException(statementId));
        List<StatementItem> items = statementItemPort.findByStatementId(statementId);
        BigDecimal newClosing = recalculateClosing(statement.balanceOpening(), items);
        bankStatementPort.updateBalanceClosing(statementId, newClosing);
    }

    private BigDecimal recalculateClosing(BigDecimal balanceOpening, List<StatementItem> items) {
        BigDecimal result = balanceOpening;
        for (StatementItem item : items) {
            if (item.type() == ItemType.W) {
                result = result.add(item.amount());
            } else {
                result = result.subtract(item.amount());
            }
        }
        return result;
    }
}
