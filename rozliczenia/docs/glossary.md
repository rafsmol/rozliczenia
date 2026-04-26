# Słownik domenowy

> Opiekun: `context-keeper`. Dopisuje nowe pojęcia, gdy pojawiają się w sprincie.

| Pojęcie | Definicja | Pierwsze wystąpienie |
|---|---|---|
| **Rozliczenie** | Dokument finansowy wiążący strony transakcji. Szczegółowa definicja do spisania w Sprincie 1+ przez analityka. | Sprint 0 (placeholder) |
| **`app_metadata`** | Tabela klucz–wartość w PostgreSQL przechowująca metadane aplikacji (w Sprincie 0 tylko `version`). Zarządzana przez Flyway. | Sprint 0 |
| **Wersja aplikacji** | Ciąg znaków (np. `0.0.1-SNAPSHOT`) przechowywany w `app_metadata` pod kluczem `version`, odczytywany przez backend, prezentowany na frontendzie. | Sprint 0 |
| **hexagonal architecture** | Wzorzec architektoniczny backendu (ports-and-adapters). Warstwy: `domain` (czysta logika domenowa), `application` (use-cases, porty), `infrastructure` (adaptery JPA/DB), `api` (kontrolery REST, DTO). Zapewnia niezależność domeny od frameworka. | Sprint 0 |
| **kustomize** | Narzędzie do zarządzania manifestami Kubernetes bez szablonowania. `k8s/base/` zawiera zasoby wspólne, `k8s/overlays/` zawiera konfiguracje środowiskowe (dev, prod). Wbudowane w `kubectl` od v1.14. | Sprint 0 |
| **nginx-unprivileged** | Wariant obrazu nginx działający bez uprawnień root, nasłuchujący na porcie 8080 (zamiast standardowego 80). Używany w kontenerze frontendu — wymagany przez polityki bezpieczeństwa k8s. Wpływa na konfigurację nginx.conf i manifestów k8s. | Sprint 0 |
| **Wyciąg bankowy (BankStatement)** | Główny dokument finansowy w systemie. Zawiera nagłówek (IBAN rachunku, data, waluta, saldo otwarcia/zamknięcia) oraz listę pozycji (operacji). Klasa domenowa: `BankStatement`; tabela: `bank_statements`. | Sprint 01a |
| **Pozycja wyciągu (StatementItem)** | Pojedyncza operacja finansowa w ramach wyciągu bankowego. Posiada typ (W — wpłata, Y — wypłata), kwotę, opis i opcjonalne przypisanie do kontrahenta. Klasa domenowa: `StatementItem`; tabela: `statement_items`. | Sprint 01a |
| **Kontrahent (Contractor)** | Podmiot będący stroną transakcji finansowej (firma lub osoba). Identyfikowany przez unikalną nazwę. Może być przypisany do wielu pozycji wyciągów. Klasa domenowa: `Contractor`; tabela: `contractors`. | Sprint 01a |
| **Status wyciągu** | Stan cyklu życia wyciągu bankowego. Dozwolone wartości: W (Wprowadzony — roboczy), Z (Zatwierdzony), X (Anulowany). Przejścia: W→Z (zatwierdzenie) lub W→X (anulowanie); nieodwracalne. Status kaskadowo przenoszony na pozycje wyciągu. | Sprint 01a |
| **Typ pozycji (ItemType)** | Klasyfikacja operacji w wyciągu. W — wpłata (uznanie rachunku), Y — wypłata (obciążenie rachunku). | Sprint 01a |
| **Inline edit** | Tryb edycji wiersza tabeli bez przejścia do osobnego ekranu. Aktywowany ikoną edycji przy danym wierszu; wyświetla formularz w miejscu wiersza. Stosowany w widoku szczegółów wyciągu dla edycji pozycji. | Sprint 01b |
