package com.rozliczenia.api.dto;

import com.rozliczenia.domain.ItemType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateStatementItemRequest(
        @NotNull(message = "ID kontrahenta jest wymagane")
        Long contractorId,

        @NotNull(message = "Numer pozycji jest wymagany")
        @Positive(message = "Numer pozycji musi być dodatni")
        Integer itemNumber,

        @NotNull(message = "Typ pozycji jest wymagany")
        ItemType type,

        @NotNull(message = "Kwota jest wymagana")
        @Positive(message = "Kwota musi być dodatnia")
        BigDecimal amount,

        @NotBlank(message = "Tytuł jest wymagany")
        @Size(max = 500, message = "Tytuł nie może przekraczać 500 znaków")
        String title,

        @NotNull(message = "Data transakcji jest wymagana")
        LocalDate transactionDate,

        @NotNull(message = "Data wpisu jest wymagana")
        LocalDate entryDate
) {
}
