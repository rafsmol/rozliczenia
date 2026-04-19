# Sprint 00 — Hello World

- **Data startu:** 2026-04-19
- **Zakres:** Postawienie środowiska: PostgreSQL + backend Spring Boot + frontend Angular za nginxem, wszystko na Kubernetes (OrbStack). Frontend pokazuje numer wersji pobrany z backendu, który czyta go z tabeli `app_metadata`.
- **Cel nauki:** Pierwsze uruchomienie pracy z zespołem agentów AI — każdy agent robi swoją część, właściciel tylko odbiera.

## Wymagania w scope

- REQ-001 Środowisko na k8s
- REQ-002 Tabela `app_metadata` z wersją
- REQ-003 Endpoint `GET /api/version`
- REQ-004 Widok „Hello World"
- REQ-005 E2E test smoke

Szczegóły w `docs/requirements.md`.

## Definition of Done (sprint)

- Wszystkie REQ-001..005 w statusie `verified`
- `kubectl apply -k k8s/overlays/dev` (albo równoważny skrypt) stawia pełne środowisko bez błędów
- Otwarcie strony w przeglądarce pokazuje „Rozliczenia — wersja 0.0.1-SNAPSHOT"
- E2E test przechodzi na CI (lub przynajmniej lokalnie, udokumentowane jak odpalić)
- `README.md` zawiera instrukcję uruchomienia od zera
- `CLAUDE.md` zaktualizowany (faza, historia sprintów, data)
- ADR-001 „Stack i struktura projektu" w statusie accepted

## Plan — podział pracy między agentów

Kolejność jest ważna. Agenci powinni być wywoływani w tej sekwencji:

### Krok 1. Analyst → potwierdzenie wymagań
- Zweryfikuj REQ-001..005 z właścicielem (Rafał).
- Zmień status z `proposed` na `accepted`.

### Krok 2. Architect → ADR-001
- Napisz `docs/decisions/ADR-001-stack-i-struktura.md` zawierający decyzje: Java 25, Gradle Kotlin DSL, Spring Boot 3.x, Angular najnowszy stabilny z signals, PostgreSQL 16, Flyway, nginx, k8s przez kustomize, hexagonal dla backendu.
- Zaktualizuj `docs/architecture.md` (diagramy już są, uzupełnij szczegóły jeśli potrzeba).

### Krok 3. Backend-dev → backend + migracje + Dockerfile
- Wygeneruj szkielet Gradle (`gradle init` albo ręcznie): `backend/build.gradle.kts`, `backend/settings.gradle.kts`, `gradle/libs.versions.toml`.
- Struktura pakietów `com.rozliczenia` wg sekcji 3 `docs/architecture.md`.
- Migracja `db/migrations/V1__app_metadata.sql` — tworzy tabelę i wstawia seed.
- Endpoint `GET /api/version` zwracający `VersionResponse { version: String }`.
- Testy jednostkowe (AppMetadataService) + integracyjny z Testcontainers.
- `backend/Dockerfile` multi-stage.
- `application.yml` z profilami `dev`, `test`, `prod` (Postgres URL z env vars w k8s).

### Krok 4. Frontend-dev → Angular + nginx + Dockerfile
- `ng new frontend --standalone --routing --style=scss`.
- Feature `features/version` z komponentem + `VersionService` wołającym `/api/version`.
- Widok: „Rozliczenia — wersja {{ version() }}".
- Obsługa błędu (error signal, komunikat).
- Test `.spec.ts` dla komponentu i serwisu.
- `frontend/Dockerfile` multi-stage (node build → nginx serve).
- `frontend/nginx.conf` z proxy `/api/* → backend-service:8080` i fallbackiem SPA.

### Krok 5. Architect/Backend-dev → manifesty k8s
- `k8s/base/` z namespacem, Postgres StatefulSet + Service, backend Deployment + Service, frontend Deployment + Service, kustomization.
- `k8s/overlays/dev/` z ConfigMapem dla poświadczeń DB (Sprint 0: prosty ConfigMap/Secret, proper sekret w Sprincie 1+).
- Dokumentacja jak zbudować obrazy lokalnie dla OrbStack (`docker build ...` albo skrypt `scripts/build-images.sh`).

### Krok 6. Tester → test plan + e2e + weryfikacja
- Test plan w sekcji „Test plan" tego pliku (poniżej).
- E2E z Playwright w `tests/e2e/` — scenariusz smoke.
- Uruchomienie testów backendu i frontendu, weryfikacja REQ.
- Rekomendacja: zamykać sprint czy nie.

### Krok 7. Context-keeper → aktualizacja CLAUDE.md
- Sekcje 2, 9, 10 w `CLAUDE.md`.
- Nowe pojęcia do `glossary.md` (jeśli się pojawiły).
- Retro tego pliku (sekcja poniżej).

## Test plan

Do wypełnienia przez `tester` w Kroku 6.

| ID | Scenariusz | REQ | Narzędzie | Wynik |
|---|---|---|---|---|
| TC-001 | Flyway tworzy `app_metadata` przy starcie backendu | REQ-002 | Testcontainers | — |
| TC-002 | `GET /api/version` zwraca 200 i poprawny body | REQ-003 | Integration test (Spring Boot Test) | — |
| TC-003 | Komponent Angulara renderuje wersję z serwisu | REQ-004 | `*.spec.ts` | — |
| TC-004 | E2E: frontend pokazuje wartość zgodną z `app_metadata.value` | REQ-004, REQ-005 | Playwright na k8s OrbStack | — |
| TC-005 | Brak rekordu w DB → frontend pokazuje sensowny błąd | REQ-003, REQ-004 | E2E z manipulacją DB | — |

## Retrospektywa

Do wypełnienia przez `context-keeper` po zamknięciu sprintu.

- **Co się udało:**
- **Co było trudne:**
- **Co poprawić w kolejnym sprincie:**
- **Wersja na koniec sprintu:** 0.0.1-SNAPSHOT
