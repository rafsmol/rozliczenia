package com.rozliczenia.api.dto;

import com.rozliczenia.api.validation.ValidIban;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateBankStatementRequest(
        @NotNull(message = "Data wyciągu jest wymagana")
        LocalDate statementDate,

        @NotBlank(message = "Numer wyciągu jest wymagany")
        @Size(max = 50, message = "Numer wyciągu nie może przekraczać 50 znaków")
        String statementNumber,

        @NotBlank(message = "Waluta jest wymagana")
        @Size(min = 3, max = 3, message = "Kod waluty musi mieć dokładnie 3 znaki")
        String currency,

        @NotBlank(message = "IBAN jest wymagany")
        @ValidIban
        String iban,

        @NotNull(message = "Saldo otwarcia jest wymagane")
        BigDecimal balanceOpening,

        String notes
) {
}
