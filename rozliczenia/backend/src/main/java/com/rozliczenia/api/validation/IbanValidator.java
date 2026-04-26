package com.rozliczenia.api.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.math.BigInteger;

/**
 * Walidator IBAN oparty o algorytm Modulo-97 (ISO 13616).
 * Bez zewnętrznych bibliotek — zgodnie z ADR-003.
 */
public class IbanValidator implements ConstraintValidator<ValidIban, String> {

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return false;
        }
        String iban = value.replaceAll("\\s", "").toUpperCase();
        if (iban.length() < 4 || iban.length() > 34) {
            return false;
        }
        // Przesuń pierwsze 4 znaki na koniec
        String rearranged = iban.substring(4) + iban.substring(0, 4);
        // Zamień litery na cyfry (A=10, B=11, ..., Z=35)
        StringBuilder numeric = new StringBuilder();
        for (char c : rearranged.toCharArray()) {
            if (Character.isLetter(c)) {
                numeric.append(c - 'A' + 10);
            } else if (Character.isDigit(c)) {
                numeric.append(c);
            } else {
                return false;
            }
        }
        return new BigInteger(numeric.toString()).mod(BigInteger.valueOf(97)).intValue() == 1;
    }
}
