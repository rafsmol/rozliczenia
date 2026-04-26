package com.rozliczenia.domain;

/**
 * Wyjątek domenowy rzucany przy próbie zmiany statusu wyciągu z niedozwolonego stanu.
 */
public class InvalidStatementStatusException extends RuntimeException {

    public InvalidStatementStatusException(String message) {
        super(message);
    }
}
