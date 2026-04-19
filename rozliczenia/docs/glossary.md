# Słownik domenowy

> Opiekun: `context-keeper`. Dopisuje nowe pojęcia, gdy pojawiają się w sprincie.

| Pojęcie | Definicja | Pierwsze wystąpienie |
|---|---|---|
| **Rozliczenie** | Dokument finansowy wiążący strony transakcji. Szczegółowa definicja do spisania w Sprincie 1+ przez analityka. | Sprint 0 (placeholder) |
| **`app_metadata`** | Tabela klucz–wartość w PostgreSQL przechowująca metadane aplikacji (w Sprincie 0 tylko `version`). | Sprint 0 |
| **Wersja aplikacji** | Ciąg znaków (np. `0.0.1-SNAPSHOT`) przechowywany w `app_metadata` pod kluczem `version`, odczytywany przez backend, prezentowany na frontendzie. | Sprint 0 |
