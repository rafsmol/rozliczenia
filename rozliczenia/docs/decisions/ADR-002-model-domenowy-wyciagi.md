# ADR-002 — Model domenowy wyciągów bankowych

- **Data:** 2026-04-20
- **Status:** accepted
- **Autor:** architect

## Kontekst

Sprint 01 wprowadza pierwszą domenę biznesową: wyciągi bankowe (`bank_statements`), pozycje wyciągów (`statement_items`) i kontrahentów (`contractors`). Musimy zdecydować o sposobie reprezentacji wartości walutowych, statusów, relacji JPA oraz kolumn audytowych — decyzje te wpływają na schemat DB, encje JPA i model domenowy jednocześnie.

Projekt jest aplikacją finansową — poprawność arytmetyczna i audytowalność są wymaganiami pierwszorzędnymi.

## Decyzja

### 1. Wartości walutowe: `BigDecimal` w Javie, `NUMERIC(19,4)` w PostgreSQL

Salda (`balance_opening`, `balance_closing`) i kwoty pozycji (`amount`) przechowywane jako `NUMERIC(19,4)` w DB oraz `BigDecimal` w Javie (mapowanie przez JPA `@Column(precision=19, scale=4)`).

Uzasadnienie: `NUMERIC` w PostgreSQL przechowuje wartości bez zaokrągleń zmiennoprzecinkowych. 4 miejsca dziesiętne wystarczają dla walut standardowych (PLN, EUR, USD) i waluty niszowe (np. kuwejcki dinar — 3 miejsca). 19 cyfr całkowitych pokrywa wartości do 10^15 PLN — margines dostateczny.

### 2. Statusy jako enum Java z przechowywaniem VARCHAR w DB

Enum `StatementStatus { W, Z, X }` i `ItemType { W, Y }` zdefiniowane w pakiecie `domain`.

W JPA: `@Enumerated(EnumType.STRING)` na polach encji, co daje czytelne wartości w DB.

W migracji Flyway: kolumny `status` i `type` jako `VARCHAR(1)` z ograniczeniem `CHECK` (np. `CHECK (status IN ('W', 'Z', 'X'))`). Ograniczenie DB jest barierą drugiej linii — zabezpiecza przed błędami poza aplikacją.

Uzasadnienie: `STRING` zamiast `ORDINAL` eliminuje ryzyko błędu przy zmianie kolejności wartości enuma. Ograniczenie `CHECK` w DB jest niezależne od ORM.

### 3. Relacje JPA: `@ManyToOne` z lazy loading

Relacja `StatementItemEntity → BankStatementEntity`: `@ManyToOne(fetch = FetchType.LAZY)` z `@JoinColumn(name = "statement_id", nullable = false)`.

Relacja `StatementItemEntity → ContractorEntity`: `@ManyToOne(fetch = FetchType.LAZY)` z `@JoinColumn(name = "contractor_id", nullable = false)`.

Relacja `BankStatementEntity → List<StatementItemEntity>`: brak odwrotnego mapowania `@OneToMany` w encji wyciągu — celowo. Pozycje są ładowane przez osobne zapytanie w repozytorium gdy potrzebne (np. podczas zmiany statusu). Unika N+1 i przypadkowego ładowania całej kolekcji przy każdym odczycie nagłówka.

Uzasadnienie: LAZY loading domyślnie zapobiega niezamierzonym odpytaniom DB. Brak `@OneToMany` w `BankStatementEntity` wymusza świadome pobieranie pozycji — zgodnie z zasadą najniższego zaskoczenia dla zespołu.

### 4. Kolumny audytowe: Spring Data Auditing, `created_by`/`updated_by` = "system" w Sprint 01

Kolumny `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `created_by VARCHAR(100)`, `updated_by VARCHAR(100)` we wszystkich tabelach biznesowych.

Mechanizm: `@EntityListeners(AuditingEntityListener.class)` + `@CreatedDate`, `@LastModifiedDate`, `@CreatedBy`, `@LastModifiedBy` na polach encji JPA. W konfiguracji Spring Boot: `@EnableJpaAuditing` z bean `AuditorAware<String>` zwracającym stały `"system"` w Sprint 01 (brak autentykacji).

Uzasadnienie: Infrastruktura audytowa jest tańsza do wdrożenia teraz niż jako refaktoring przy wprowadzaniu autentykacji. `AuditorAware` jako interfejs w `infrastructure` zostanie zastąpiony implementacją opartą o Spring Security w momencie wdrożenia autentykacji (Sprint 2+) — bez zmian w encjach.

### 5. Klasa bazowa encji audytowych

Wspólna klasa bazowa `AuditableEntity` (package `infrastructure`) z polami `created_at`, `updated_at`, `created_by`, `updated_by` i adnotacjami Spring Data Auditing. Encje `BankStatementEntity`, `StatementItemEntity`, `ContractorEntity` dziedziczą po `AuditableEntity`.

## Konsekwencje

### Pozytywne
- `NUMERIC(19,4)` gwarantuje dokładność arytmetyczną — fundamentalne dla aplikacji finansowej.
- `CHECK` w DB jako siatka bezpieczeństwa — schemat jest samodokumentujący i odporny na błędy poza aplikacją.
- `LAZY` + brak `@OneToMany` eliminuje potencjalne N+1 przy liście wyciągów.
- Infrastruktura audytowa gotowa przed autentykacją — migracja do Spring Security nie wymaga zmian w encjach.
- `AuditableEntity` eliminuje duplikację pól audytowych w każdej encji.

### Negatywne / kompromisy
- `AuditorAware` zwracający `"system"` jest technicznym długiem — jawnie akceptowany do Sprint 2.
- Brak `@OneToMany` wymaga explicite ładowania pozycji w use-case'ach zmiany statusu — więcej kodu, ale bardziej czytelna intencja.
- `@Enumerated(STRING)` przechowuje string zamiast kodu numerycznego — minimalny overhead miejsca w DB (nieistotny przy tej skali).

## Alternatywy rozważone

- **`FLOAT`/`DOUBLE` dla kwot** — kategorycznie odrzucone; `IEEE 754` wprowadza błędy zaokrągleń niedopuszczalne w finansach.
- **`@Enumerated(ORDINAL)`** — odrzucone; zmiana kolejności enum = ciche uszkodzenie danych.
- **`@OneToMany` w `BankStatementEntity`** — odrzucone; powoduje przypadkowe ładowanie wszystkich pozycji przy każdym odczycie nagłówka (np. lista wyciągów).
- **Ręczne wypełnianie `created_at`/`updated_at` w serwisach** — odrzucone; Spring Data Auditing jest niezawodniejszy i spójniejszy.
- **Tabela audytowa oddzielna (event sourcing)** — zbędna złożoność na tym etapie; YAGNI.

## Linki

- Wymagania dotknięte: REQ-006, REQ-007
- Powiązane ADR: ADR-001
- Sprint: 01a
