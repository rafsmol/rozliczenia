# ADR-003 — Projekt API REST dla wyciągów bankowych

- **Data:** 2026-04-20
- **Status:** accepted
- **Autor:** architect

## Kontekst

Sprint 01 wymaga zaprojektowania REST API dla modułu wyciągów bankowych. Kluczowe decyzje dotyczą: struktury URL, obsługi zmian statusu, sposobu zwracania agregatów (nagłówek + pozycje + sumy), walidacji IBAN oraz paginacji. API musi być spójne z konwencjami z ADR-001 (prefix `/api/v1/`, RFC 9457 dla błędów).

## Decyzja

### 1. Zmiany statusu jako osobne endpointy POST

```
POST /api/v1/bank-statements/{id}/approve
POST /api/v1/bank-statements/{id}/cancel
```

Uzasadnienie: zmiana statusu to komenda biznesowa (operacja z efektem ubocznym na całym agregacie — wyciąg + pozycje), a nie modyfikacja pola. Osobne URL-e są czytelniejsze semantycznie niż `PATCH` z `{"status": "Z"}` i lepiej wyrażają intencję. Alingnuje z RESTful resource actions (sub-resource jako akcja).

### 2. Edycja nagłówka wyciągu przez PUT

```
PUT /api/v1/bank-statements/{id}
```

Pełna podmiana nagłówka (wszystkie pola edytowalne). Klient przesyła kompletne DTO nagłówka. Status wyciągu nie jest polem edytowalnym przez ten endpoint — wyłącznie przez `/approve` i `/cancel`.

Uzasadnienie: `PUT` dla pełnej podmiany zasobu jest semantycznie poprawny. `PATCH` (częściowa aktualizacja) jest zbędna na tym etapie — formularz edycji i tak wysyła wszystkie pola nagłówka. YAGNI.

### 3. Pozycje jako sub-resource wyciągu

```
GET    /api/v1/bank-statements/{id}/items
POST   /api/v1/bank-statements/{id}/items
PUT    /api/v1/bank-statements/{id}/items/{itemId}
DELETE /api/v1/bank-statements/{id}/items/{itemId}
```

Uzasadnienie: pozycje nie mają samodzielnej tożsamości poza wyciągiem — są zagregowane pod wyciągiem. Sub-resource URL wyrażą tę zależność wprost. Kontrahent przypisywany przez `contractorId` w body pozycji — nie przez osobny sub-resource.

### 4. Sumy (counts + totals) w DTO wyciągu — nie w osobnym endpoincie

Endpoint `GET /api/v1/bank-statements/{id}` zwraca jeden DTO zawierający:
- pola nagłówka wyciągu
- `itemCount` (liczba pozycji)
- `depositCount`, `depositTotal` (liczba i suma wpłat)
- `withdrawalCount`, `withdrawalTotal` (liczba i suma wypłat)
- lista pozycji (`items`)

Uzasadnienie: ekran szczegółów (REQ-014) potrzebuje nagłówka + sum + pozycji jednocześnie — jeden request zamiast dwóch. Osobny `GET .../summary` byłby over-engineeringiem dla obecnego zakresu. Jeśli w przyszłości pojawi się potrzeba pobrania samych sum bez pozycji, wystarczy dodać endpoint — bez breaking change.

Lista wyciągów (`GET /api/v1/bank-statements`) zwraca DTO bez pozycji, z `itemCount`, `depositTotal`, `withdrawalTotal` przeliczonymi przez zapytanie DB.

### 5. Walidacja IBAN: adnotacja Bean Validation z logiką Modulo-97

Własna adnotacja `@ValidIban` w pakiecie `api` (lub `application`) z `ConstraintValidator` implementującym algorytm Modulo-97 (ISO 13616). Nie używamy zewnętrznej biblioteki.

Uzasadnienie: algorytm Modulo-97 jest prosty (~20 linii), dobrze udokumentowany i stabilny. Dodanie zależności zewnętrznej (np. `iban4j`) tylko dla walidacji IBAN to over-engineering. Własna implementacja jest testowalna jednostkowo.

Błędy walidacji Bean Validation są automatycznie przechwytywane przez Spring i mapowane na 400 przez `GlobalExceptionHandler` (rozszerzony o `MethodArgumentNotValidException`).

### 6. Paginacja listy wyciągów: Spring Data `Page` z parametrami `page`, `size`, `sort`

```
GET /api/v1/bank-statements?page=0&size=20&sort=statementDate,desc&iban=...&statementNumber=...
```

Domyślnie: `page=0`, `size=20`, `sort=statementDate,desc`.

Filtrowanie server-side przez parametry query string — nie client-side. Serwis aplikacyjny przyjmuje `BankStatementFilter` (record domenowy) i `Pageable`. Wynik zwracany jako `Page<BankStatementSummaryDto>`.

Uzasadnienie: server-side filtrowanie jest konieczne gdy danych będzie więcej niż jeden ekran. Client-side filter byłby niewystarczający przy paginacji. `Spring Data Page` to standardowy mechanizm — brak potrzeby własnego rozwiązania.

### 7. Obsługa błędów biznesowych: własne wyjątki domenowe + 422 Unprocessable Entity

Wyjątki domenowe:
- `InvalidStatementStatusException` — próba operacji niedozwolonej dla danego statusu (np. edycja Z/X, ponowne zatwierdzanie)
- `StatementNotFoundException` — wyciąg o podanym id nie istnieje
- `ContractorNotFoundException` — kontrahent o podanym id nie istnieje

Mapowanie w `GlobalExceptionHandler`:
- `InvalidStatementStatusException` → 422 Unprocessable Entity (RFC 9457)
- `StatementNotFoundException`, `ContractorNotFoundException` → 404 Not Found
- `MethodArgumentNotValidException` → 400 Bad Request z listą naruszeń

Uzasadnienie: 422 precyzyjnie wyraża, że żądanie było składniowo poprawne, ale reguły biznesowe uniemożliwiły jego realizację. Spójne z kryteriami akceptacji REQ-008.

## Konsekwencje

### Pozytywne
- Oddzielne endpointy dla akcji biznesowych (`/approve`, `/cancel`) są czytelniejsze i łatwiejsze do audytowania w logach.
- Jeden request na szczegóły wyciągu (nagłówek + pozycje + sumy) — prostszy frontend.
- Server-side paginacja + filtrowanie skaluje się poprawnie.
- Własna walidacja IBAN bez zewnętrznych zależności.
- Spójna obsługa błędów (RFC 9457) rozszerza wzorzec z Sprint 0.

### Negatywne / kompromisy
- `GET /api/v1/bank-statements/{id}` zwracający pełną listę pozycji może być kosztowny przy wyciągach z setkami pozycji — akceptowalne w Sprint 01, do rewizji jeśli pojawi się realna potrzeba.
- `PUT` zamiast `PATCH` dla nagłówka wymaga od klienta wysłania wszystkich pól — frontend musi załadować bieżące dane przed edycją (i tak to robi).

## Alternatywy rozważone

- **PATCH dla edycji nagłówka** — zbędna złożoność (JSON Merge Patch lub JSON Patch), YAGNI.
- **`GET .../summary` jako osobny endpoint** — generuje dwa requesty na ekran szczegółów; odrzucone.
- **Client-side filtrowanie listy wyciągów** — nie skaluje się z paginacją; odrzucone.
- **Biblioteka `iban4j` do walidacji IBAN** — zbędna zależność dla 20 linii kodu; odrzucone.
- **Status jako pole w PATCH** — ukrywa semantykę operacji domenowej; odrzucone na rzecz explicite akcji.

## Linki

- Wymagania dotknięte: REQ-008, REQ-009, REQ-010
- Powiązane ADR: ADR-001, ADR-002
- Sprint: 01a
