package com.rozliczenia.domain;

public class StatementItemNotFoundException extends RuntimeException {

    public StatementItemNotFoundException(Long id) {
        super("Nie znaleziono pozycji wyciągu o id: " + id);
    }
}
