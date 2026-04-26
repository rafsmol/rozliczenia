# Architektura — Rozliczenia

> Dokument żywy. Opiekun: `architect`. Każda zmiana > trywialna = ADR w `docs/decisions/`.

## 1. Widok wysokopoziomowy (C4 — Context)

```mermaid
flowchart LR
    User([Użytkownik])
    Browser[Przeglądarka]
    Web[nginx<br/>serwuje SPA + proxy /api]
    App[Backend Spring Boot]
    DB[(PostgreSQL)]

    User --> Browser --> Web
    Web -- /api/* --> App
    App --> DB
```

## 2. Widok kontenerów (C4 — Containers)

- **frontend (nginx)** — pod w k8s, serwuje zbudowanego Angulara z `/usr/share/nginx/html`, proxy `/api/*` do `backend-service`.
- **backend (Spring Boot)** — pod w k8s, port 8080, healthchecki `/actuator/health`.
- **postgres** — pod w k8s (na dev — StatefulSet z emptyDir lub hostpath; w produkcji managed DB).

## 3. Warstwy backendu (hexagonal)

```
com.rozliczenia
├── domain         # Encje domenowe, reguły biznesowe, porty (interfejsy). Czysta Java.
├── application    # Use-case'y (services), transakcje, orkiestracja portów.
├── infrastructure # Adaptery: JPA repo, Flyway, klienci HTTP, konfiguracja Spring.
└── api            # REST controllers, DTO, mapping, exception handlers.
```

Zależności: `api` → `application` → `domain`. `infrastructure` implementuje porty zdefiniowane w `domain`.

## 4. Warstwy frontendu

```
src/app
├── core/
│   ├── layout/        # AppShellComponent — sidenav + toolbar (od Sprint 01b)
│   └── interceptors/  # opcjonalne
├── shared/
│   └── components/    # reusable: confirm-dialog, loading-spinner itp.
└── features/
    ├── version/       # Sprint 0: pokazuje numer wersji
    ├── statements/    # Sprint 01b: wyciągi bankowe (list, detail, form)
    └── contractors/   # Sprint 01b: kontrahenci (list)
```

Angular Material z motywem teal (primary) + amber (accent). Lazy-loaded standalone routing. Signals do stanu lokalnego. Server-side filtrowanie i paginacja.

## 5. Baza danych

- PostgreSQL 16+.
- Migracje: Flyway, `db/migrations/V<N>__<opis>.sql`.
- Wartości walutowe: `NUMERIC(19,4)` — bez zaokrągleń zmiennoprzecinkowych.
- Statusy jako `VARCHAR(1)` z `CHECK` constraint.
- Kolumny audytowe (`created_at`, `updated_at`, `created_by`, `updated_by`) we wszystkich tabelach biznesowych.

### Schemat Sprint 0
- `app_metadata` — klucz-wartość, seed z numerem wersji.

### Schemat Sprint 01 (planowany)
- `contractors` — id, name, kolumny audytowe
- `bank_statements` — id, statement_number, statement_date, currency (ISO 4217), iban, balance_opening, balance_closing, notes, status (W/Z/X), kolumny audytowe
- `statement_items` — id, statement_id (FK), contractor_id (FK), item_number, type (W/Y), amount, title, transaction_date, booking_date, entry_date, status (W/Z/X), kolumny audytowe

## 6. Kubernetes (OrbStack dev)

```
k8s/
├── base/
│   ├── namespace.yaml
│   ├── postgres-statefulset.yaml
│   ├── postgres-service.yaml
│   ├── backend-deployment.yaml
│   ├── backend-service.yaml
│   ├── frontend-deployment.yaml
│   ├── frontend-service.yaml
│   └── kustomization.yaml
└── overlays/
    └── dev/
        ├── kustomization.yaml
        └── ingress.yaml
```

## 7. Konwencje API

- Wszystkie endpointy REST są pod prefiksem `/api/v1/` (URL versioning — decyzja z ADR-001).
- nginx kieruje `/api/*` do `backend-service:8080` — Angular i backend mają ten sam origin, brak problemów z CORS.
- Odpowiedzi błędów zgodne z RFC 9457 (Problem Details for HTTP APIs): `Content-Type: application/problem+json`.
- Konwencje nazw JSON: camelCase.
- Zmiany statusu wyciągu jako dedykowane endpointy POST: `POST .../approve`, `POST .../cancel`.
- Paginacja listy wyciągów: Spring Data `Page` z parametrami `page`, `size`, `sort`.
- Błędy reguł biznesowych (niedozwolona zmiana statusu): 422 Unprocessable Entity.

## 8. Reguły biznesowe — lokalizacja

Reguły przejścia statusu wyciągu (W→Z, W→X) siedzą w klasie domenowej `BankStatement` (metody `approve()`, `cancel()`). Serwis aplikacyjny orkiestruje — ładuje, deleguje do domeny, persystuje. Kaskada statusu na pozycje przez explicite metodę w porcie repozytorium (nie przez JPA Cascade). Szczegóły w ADR-004.

## 9. Decyzje architektoniczne

Zobacz `docs/decisions/`. Przegląd:

| ID | Tytuł | Status | Data |
|---|---|---|---|
| ADR-001 | Stack i struktura projektu | accepted | 2026-04-19 |
| ADR-002 | Model domenowy wyciągów bankowych | accepted | 2026-04-20 |
| ADR-003 | Projekt API REST dla wyciągów bankowych | accepted | 2026-04-20 |
| ADR-004 | Lokalizacja reguł biznesowych zmiany statusu | accepted | 2026-04-20 |
| ADR-005 | Architektura frontendu Sprint 01 (Material, layout, routing) | accepted | 2026-04-20 |
