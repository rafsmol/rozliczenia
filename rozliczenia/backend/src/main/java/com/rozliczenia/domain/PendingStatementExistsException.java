package com.rozliczenia.domain;

public class PendingStatementExistsException extends RuntimeException {

    public PendingStatementExistsException(String iban) {
        super("Dla konta " + iban + " istnieje niezatwierdzony wyciąg. Zatwierdź go przed wprowadzeniem nowego.");
    }
}
