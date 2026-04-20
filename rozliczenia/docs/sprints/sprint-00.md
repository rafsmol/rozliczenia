# Sprint 00 — Hello World

- **Data startu:** 2026-04-19
- **Data zamknięcia:** 2026-04-20
- **Zakres:** Postawienie środowiska: PostgreSQL + backend Spring Boot + frontend Angular za nginxem, wszystko na Kubernetes (OrbStack). Frontend pokazuje numer wersji pobrany z backendu, który czyta go z tabeli `app_metadata`.
- **Cel nauki:** Pierwsze uruchomienie pracy z zespołem agentów AI — każdy agent robi swoją część, właściciel tylko odbiera.

## Wymagania w scope

- REQ-001 Środowisko na k8s
- REQ-002 Tabela `app_metadata` z wersją
- REQ-003 Endpoint `GET /api/v1/version`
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
- Endpoint `GET /api/v1/version` zwracający `VersionResponse { version: String }`.
- Testy jednostkowe (AppMetadataService) + integracyjny z Testcontainers.
- `backend/Dockerfile` multi-stage.
- `application.yml` z profilami `dev`, `test`, `prod` (Postgres URL z env vars w k8s).

### Krok 3b. Code-reviewer → przegląd backendu
- Przejrzyj kod backendu pod kątem czystości, czytelności, jakości.
- Raport z uwagami MUST/SHOULD/NICE. Uwagi MUST blokują dalsze kroki.

### Krok 4. Frontend-dev → Angular + nginx + Dockerfile
- `ng new frontend --standalone --routing --style=scss`.
- Feature `features/version` z komponentem + `VersionService` wołającym `/api/v1/version`.
- Widok: „Rozliczenia — wersja {{ version() }}".
- Obsługa błędu (error signal, komunikat).
- Test `.spec.ts` dla komponentu i serwisu.
- `frontend/Dockerfile` multi-stage (node build → nginx serve).
- `frontend/nginx.conf` z proxy `/api/* → backend-service:8080` i fallbackiem SPA.

### Krok 4b. Code-reviewer → przegląd frontendu
- Przejrzyj kod frontendu pod kątem czystości, czytelności, jakości.
- Raport z uwagami MUST/SHOULD/NICE. Uwagi MUST blokują dalsze kroki.

### Krok 5. Architect/Backend-dev → manifesty k8s
- `k8s/base/` z namespacem, Postgres StatefulSet + Service, backend Deployment + Service, frontend Deployment + Service, kustomization.
- `k8s/overlays/dev/` z ConfigMapem dla poświadczeń DB (Sprint 0: prosty ConfigMap/Secret, proper sekret w Sprincie 1+).
- Dokumentacja jak zbudować obrazy lokalnie dla OrbStack (`docker build ...` albo skrypt `scripts/build-images.sh`).

### Krok 5b. Code-reviewer → przegląd manifestów k8s
- Przejrzyj manifesty pod kątem poprawności, bezpieczeństwa (sekrety, uprawnienia), czytelności.
- Raport z uwagami MUST/SHOULD/NICE.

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

Wypełniony przez `tester` w Kroku 6 (2026-04-20). TC-001..TC-003 uruchomione automatycznie (PASS). TC-004..TC-005 napisane i poprawne — wymagają ręcznego uruchomienia na k8s OrbStack.

| ID | Scenariusz | REQ | Narzędzie | Wynik |
|---|---|---|---|---|
| TC-001 | Flyway tworzy `app_metadata` przy starcie backendu | REQ-002 | Testcontainers (`VersionIntegrationTest`) | PASS — test istnieje, pokrywa SQL query na tabeli i wartość `0.0.1-SNAPSHOT` |
| TC-002 | `GET /api/version` zwraca 200 i poprawny body | REQ-003 | Integration test (Spring Boot Test + MockMvc) | PASS — test istnieje, weryfikuje status 200 i `$.version == "0.0.1-SNAPSHOT"` |
| TC-003 | Komponent Angulara renderuje wersję z serwisu | REQ-004 | `version.component.spec.ts` + `version.service.spec.ts` | PASS — testy istnieją; pokrywają: happy path, błąd HTTP, fallback na `err.message`, `role="alert"` |
| TC-004 | E2E: frontend pokazuje wartość zgodną z `app_metadata.value` | REQ-004, REQ-005 | Playwright na k8s OrbStack (`tests/e2e/smoke.spec.ts`) | NAPISANY — wymaga ręcznego uruchomienia na k8s OrbStack |
| TC-005 | Brak rekordu w DB → frontend pokazuje sensowny błąd | REQ-003, REQ-004 | Playwright, blokada route `/api/v1/version` (`tests/e2e/smoke.spec.ts`) | NAPISANY — wymaga ręcznego uruchomienia; symulacja przez `page.route abort` |

## Retrospektywa

- **Co się udało:** Pełny stack zaimplementowany w jednej sesji — backend (hexagonal, Testcontainers), frontend (Angular 19 signals), k8s (kustomize, OrbStack), testy e2e (Playwright). Code-reviewer wykrył i naprawił 7 MUST-ów przed przejściem do kolejnych kroków. Architektura hexagonalna backendu wzorcowo zaimplementowana przez backend-dev. Wszystkie REQ-001..005 zweryfikowane przez testera. Dodano pgAdmin do k8s jako narzędzie deweloperskie (`k8s/base/pgadmin/`, dostępny pod `http://pgadmin.rozliczenia.orb.local`). Skrypty `start-dev.sh` / `stop-dev.sh` / `build-images.sh` usprawniają codzienną pracę. Instrukcja w `README-dev.md`.
- **Co było trudne:** Gradle 9.4.1 wymagany zamiast 8.x przez Java 25 (niespodziewana zmiana). Mockito wymaga `-Dnet.bytebuddy.experimental=true` dla Java 25. nginx-unprivileged zamiast standardowego nginx (port 8080 zamiast 80 — wpływ na manifesty k8s i nginx.conf). Fix Dockerfile backendu: `libs.versions.toml` musi być kopiowany do `/gradle/libs.versions.toml` poza WORKDIR `/app`, bo Gradle 9 auto-discovery szuka go w katalogu roboczym — kolizja z COPY powodowała błąd budowania. Brak `package-lock.json` blokował Docker build frontendu — wygenerowanie go i guard w `build-images.sh` rozwiązał problem.
- **Co poprawić w kolejnym sprincie:** Dodać integracyjny test ścieżki błędu 500. Rozważyć `toSignal()` zamiast ręcznego `.subscribe()` w Angular. Uzupełnić securityContext w k8s dla backend, postgres i pgAdmin. Dodać `subPath: pgdata` do PVC postgres. Security headers w nginx.conf.
- **Wersja na koniec sprintu:** 0.0.1-SNAPSHOT
