# Projekt: Rozliczenia

> Opiekunem tego pliku jest agent `context-keeper`. Aktualizować po każdym sprincie i znaczącej decyzji architektonicznej.

## 1. Cel projektu

Aplikacja finansowa do rozliczeń. **Główny cel właściciela: nauka pracy z agentami AI** — iteracyjny rozwój w małych sprintach, odbiory funkcjonalne, rozbudowywane wymagania.

## 2. Stan aktualny

- **Faza:** Sprint 03a zakończony — Keycloak na K8s
- **Data ostatniej aktualizacji:** 2026-04-29
- **Wersja aplikacji:** 0.0.1-SNAPSHOT

Szczegóły implementacji każdego sprintu w `docs/sprints/sprint-NN.md`.

## 3. Stack technologiczny

| Warstwa | Technologia | Wersja |
|---|---|---|
| Backend | Java + Spring Boot | Java 25 LTS, Spring Boot 3.x |
| Build backend | Gradle z Kotlin DSL | najnowszy stabilny |
| Frontend | Angular + TypeScript | najnowszy stabilny (standalone components, signals) |
| Baza danych | PostgreSQL 16+ | — |
| Migracje DB | Flyway | kompatybilny ze Spring Boot 3.x |
| Serwer webowy | nginx | stable |
| Orchestration | Kubernetes / OrbStack | — |

Decyzje dot. stacku: ADR-001 (`docs/decisions/ADR-001-stack-i-struktura.md`). Pozostałe ADR: `docs/decisions/`.

## 4. Konwencje

### Git
- Branche: `sprint-NN/<typ>/<opis>`, np. `sprint-00/backend/version-endpoint`
- Commity: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`)
- Każdy sprint kończy się tagiem `sprint-NN-end`

### Kod
- **Backend:** package `com.rozliczenia`, warstwy `domain` / `application` / `infrastructure` / `api` (hexagonal)
- **Frontend:** Angular standalone components, feature folders, signals do stanu lokalnego
- **DB:** snake_case, klucz główny `id BIGINT GENERATED ALWAYS AS IDENTITY`
- Każda zmiana kodu MUSI mieć test (jednostkowy lub integracyjny)

### Wymagania
- ID `REQ-XXX` → `docs/requirements.md`
- Znaczące decyzje techniczne → ADR w `docs/decisions/ADR-NNN-tytul.md`
- Plan i retro sprintu → `docs/sprints/sprint-NN.md`

## 5. Agenci projektu

| Agent | Rola |
|---|---|
| `architect` | Decyzje architektoniczne, ADR |
| `analyst` | REQ-xxx, user story, DoD |
| `backend-dev` | Java/Spring Boot, migracje, testy |
| `frontend-dev` | Angular, UX, testy |
| `tester` | Test plan, integracyjne, e2e, weryfikacja DoD |
| `context-keeper` | Aktualność CLAUDE.md i docs/ |
| `code-reviewer` | Przegląd jakości (tylko raportuje) |

Szczegółowe definicje w `.claude/agents/`.

## 6. Zasady pracy z agentami

1. Analyst zapisuje wymaganie przed implementacją.
2. Architekt przed nową biblioteką, wzorcem lub modułem.
3. Bez testów nie ma DoD (tester ma prawo weta).
4. Context-keeper aktualizuje CLAUDE.md na koniec sprintu.
5. Każdy subagent zwraca krótkie podsumowanie: co zrobił, gdzie, co dalej.
6. Pytaj właściciela tylko o rzeczy których nie da się samodzielnie rozstrzygnąć.
7. Po każdej nowej logice domenowej (zapytania JPQL/Specification, kalkulacje, reguły biznesowe) — obowiązkowo wywołaj `code-reviewer` i `tester` przed zamknięciem zadania.
8. Analyst musi zapisać edge case'y w kryteriach akceptacji REQ (nie tylko happy path): np. "pomija anulowane", "przy równej dacie wybiera późniejszy".

## 7. Słownik domenowy

Pełny słownik w `docs/glossary.md`. Kluczowe pojęcia:

- **Rozliczenie** — dokument finansowy wiążący strony transakcji.
- **Wersja aplikacji** — metadana w tabeli `app_metadata`, odczytywana przez backend.
- **Wyciąg bankowy** — dokument finansowy rejestrujący operacje bankowe dla danego rachunku IBAN w danym okresie. Ma statusy: W (wprowadzony), Z (zatwierdzony), X (anulowany).
- **Pozycja wyciągu** — pojedyncza operacja bankowa (wpłata W lub wypłata Y) powiązana z wyciągiem i kontrahentem.
- **Kontrahent** — podmiot zewnętrzny (firma lub osoba) przypisywany do pozycji wyciągu.
- **Saldo otwarcia** — kwota na rachunku na początku okresu wyciągu; podawana przez użytkownika, domyślnie sugerowana z poprzedniego wyciągu.
- **Saldo zamknięcia** — wyliczane automatycznie przez backend jako `balanceOpening + Σ wpłat − Σ wypłat`; nie przyjmowane z API.

## 8. Historia sprintów

| Sprint | Zakres | Status | Data |
|---|---|---|---|
| 00 | Hello World — DB, backend, frontend, nginx, k8s, `/api/v1/version`, pgAdmin | zakończony — REQ-001..005 | 2026-04-20 |
| 01 | Backend domenowy (Contractor, BankStatement, StatementItem, REST CRUD, Flyway, testy) + Frontend Angular 19 (nawigacja, wyciągi, kontrahenci, 72 testy) + REQ-017 (automatyczne salda) | zakończony — REQ-006..017 | 2026-04-26 |
| 02 | CI/CD build-images.sh (flagi deploy), PostgreSQL PVC subPath:pgdata | zakończony | 2026-04-27 |
| 03a | Keycloak 24.0 na K8s — shared PG (`keycloak_db`), realm `rozliczenia`, 2 klienty OIDC, 4 role, 4 użytkownicy testowi, ADR-007 | zakończony | 2026-04-29 |

## 9. Otwarte TODO

- **[Techdebt]** Brak integracyjnego testu błędu 500 dla `GET /api/v1/version` (brak rekordu w DB)
- **[SHOULD — k8s]** `securityContext` dla podów backend, postgres, pgAdmin
- **[SHOULD — k8s]** Security headers w nginx.conf (X-Frame-Options, CSP)
- **[SHOULD — Sprint 02]** Brak `canActivate` guard na `/statements/:id/edit`
- **[NICE — Sprint 02]** Brak testu `itemColumns()` dla statusów Z/X w `statement-detail.component`
- **[NICE — Sprint 02]** Bundle Angular 566 kB > 500 kB — rozważyć lazy loading
- **[TECHDEBT — Sprint 03b]** Brak `pkceCodeChallengeMethod: "S256"` w kliencie `rozliczenia-frontend` w realm JSON
- **[TECHDEBT]** Image tag Keycloak `24.0` (rolling) — rozważyć pin do digest lub patch version (np. `24.0.5`)
