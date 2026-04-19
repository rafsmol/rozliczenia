package com.rozliczenia.api;

import com.rozliczenia.domain.VersionNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.net.URI;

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
}
