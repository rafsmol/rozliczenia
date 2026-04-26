package com.rozliczenia.domain;

/**
 * Wyjątek domenowy rzucany gdy wyciąg bankowy o podanym id nie istnieje.
 */
public class StatementNotFoundException extends RuntimeException {

    public StatementNotFoundException(Long id) {
        super("Nie znaleziono wyciągu bankowego o id: " + id);
    }
}
