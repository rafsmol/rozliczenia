package com.rozliczenia.api;

import com.rozliczenia.domain.ContractorNotFoundException;
import com.rozliczenia.domain.InvalidStatementStatusException;
import com.rozliczenia.domain.PendingStatementExistsException;
import com.rozliczenia.domain.StatementItemNotFoundException;
import com.rozliczenia.domain.StatementNotFoundException;
import com.rozliczenia.domain.VersionNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.net.URI;
import java.util.List;

/**
 * Globalny handler wyjątków mapujący wyjatki domenowe na RFC 9457 ProblemDetail.
 * Zapewnia stabilne kody HTTP i czytelne komunikaty bez stack-trace w odpowiedzi.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(VersionNotFoundException.class)
    public ProblemDetail handleVersionNotFound(VersionNotFoundException ex) {
        log.error("Blad konfiguracji: {}", ex.getMessage());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.INTERNAL_SERVER_ERROR,
                ex.getMessage()
        );
        problem.setTitle("Blad konfiguracji aplikacji");
        problem.setType(URI.create("urn:rozliczenia:error:version-not-found"));
        return problem;
    }

    @ExceptionHandler(StatementNotFoundException.class)
    public ProblemDetail handleStatementNotFound(StatementNotFoundException ex) {
        log.warn("Nie znaleziono wyciagu: {}", ex.getMessage());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Nie znaleziono wyciagu bankowego");
        problem.setType(URI.create("urn:rozliczenia:error:statement-not-found"));
        return problem;
    }

    @ExceptionHandler(StatementItemNotFoundException.class)
    public ProblemDetail handleStatementItemNotFound(StatementItemNotFoundException ex) {
        log.warn("Nie znaleziono pozycji wyciagu: {}", ex.getMessage());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Nie znaleziono pozycji wyciagu");
        problem.setType(URI.create("urn:rozliczenia:error:statement-item-not-found"));
        return problem;
    }

    @ExceptionHandler(ContractorNotFoundException.class)
    public ProblemDetail handleContractorNotFound(ContractorNotFoundException ex) {
        log.warn("Nie znaleziono kontrahenta: {}", ex.getMessage());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Nie znaleziono kontrahenta");
        problem.setType(URI.create("urn:rozliczenia:error:contractor-not-found"));
        return problem;
    }

    @ExceptionHandler(PendingStatementExistsException.class)
    public ProblemDetail handlePendingStatementExists(PendingStatementExistsException ex) {
        log.warn("Niezatwierdzony wyciąg dla IBAN: {}", ex.getMessage());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY, ex.getMessage());
        problem.setTitle("Niezatwierdzony wyciąg bankowy");
        problem.setType(URI.create("urn:rozliczenia:error:pending-statement-exists"));
        return problem;
    }

    @ExceptionHandler(InvalidStatementStatusException.class)
    public ProblemDetail handleInvalidStatementStatus(InvalidStatementStatusException ex) {
        log.warn("Niedozwolona zmiana statusu wyciagu: {}", ex.getMessage());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY, ex.getMessage());
        problem.setTitle("Niedozwolona zmiana statusu wyciagu");
        problem.setType(URI.create("urn:rozliczenia:error:invalid-statement-status"));
        return problem;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        List<String> violations = ex.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .toList();
        log.warn("Blad walidacji: {}", violations);
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST,
                "Dane wejsciowe zawieraja bledy walidacji"
        );
        problem.setTitle("Blad walidacji");
        problem.setType(URI.create("urn:rozliczenia:error:validation-failed"));
        problem.setProperty("violations", violations);
        return problem;
    }
}
