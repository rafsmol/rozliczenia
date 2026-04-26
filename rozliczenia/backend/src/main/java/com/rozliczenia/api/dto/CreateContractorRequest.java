package com.rozliczenia.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateContractorRequest(
        @NotBlank(message = "Nazwa kontrahenta nie może być pusta")
        @Size(max = 255, message = "Nazwa kontrahenta nie może przekraczać 255 znaków")
        String name
) {
}
