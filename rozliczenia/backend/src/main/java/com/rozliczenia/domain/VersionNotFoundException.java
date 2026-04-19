package com.rozliczenia.domain;

/**
 * Wyjątek domenowy rzucany gdy brak wiersza version w tabeli app_metadata.
 */
public class VersionNotFoundException extends RuntimeException {

    public VersionNotFoundException() {
        super("Brak wpisu 'version' w tabeli app_metadata");
    }
}
