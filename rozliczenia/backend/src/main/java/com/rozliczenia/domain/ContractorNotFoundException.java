package com.rozliczenia.domain;

/**
 * Wyjątek domenowy rzucany gdy kontrahent o podanym id nie istnieje.
 */
public class ContractorNotFoundException extends RuntimeException {

    public ContractorNotFoundException(Long id) {
        super("Nie znaleziono kontrahenta o id: " + id);
    }
}
