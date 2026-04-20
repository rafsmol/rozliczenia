# Wymagania — Rozliczenia

> Opiekun: `analyst`. Każde wymaganie ma ID `REQ-XXX`. Format — patrz `.claude/agents/analyst.md`.

## Statusy

- `proposed` — wpisane, jeszcze nie zaakceptowane przez właściciela
- `accepted` — zaakceptowane, w scope jakiegoś sprintu
- `implemented` — zaimplementowane przez developerów
- `verified` — przetestowane przez testera, DoD spełnione

---

## Sprint 0 — Hello World

### REQ-001: Środowisko developerskie na k8s
- **Priorytet:** must
- **Opis:** Cały stack (PostgreSQL, backend Spring Boot, nginx z Angularem) uruchamialny lokalnie na Kubernetes (OrbStack) jednym poleceniem/skryptem.
- **User story:** Jako deweloper chcę odpalić całe środowisko jednym poleceniem, aby szybko zacząć pracę.
- **Kryteria akceptacji:**
  - GIVEN sklonowane repo WHEN uruchamiam dokumentowany skrypt/komendy THEN wszystkie pody (postgres, backend, frontend) są `Running` i `Ready` w ciągu 2 minut
  - GIVEN uruchomione środowisko WHEN robię `kubectl get pods -n rozliczenia` THEN widzę 3 pody w stanie Running
- **Sprint:** 00
- **Status:** verified

### REQ-002: Tabela `app_metadata` z wersją aplikacji
- **Priorytet:** must
- **Opis:** W bazie istnieje tabela `app_metadata` (klucz–wartość) utworzona przez migrację Flyway i zawiera wiersz z wersją aplikacji.
- **User story:** Jako system chcę mieć persystentny zapis wersji, aby frontend mógł ją wyświetlić niezależnie od build-infa.
- **Kryteria akceptacji:**
  - GIVEN świeża baza WHEN backend startuje THEN Flyway wykonuje migrację V1 tworzącą `app_metadata` i wstawia wiersz `('version', '0.0.1-SNAPSHOT', <teraz>)`
  - GIVEN baza z już wykonanymi migracjami WHEN backend startuje ponownie THEN Flyway nie powtarza migracji
- **Sprint:** 00
- **Status:** verified

### REQ-003: Endpoint `GET /api/v1/version`
- **Priorytet:** must
- **Opis:** Backend wystawia REST endpoint zwracający numer wersji pobrany z tabeli `app_metadata`. Ścieżka zawiera wersję API (`v1`) aby zachować możliwość zmiany w przyszłości.
- **User story:** Jako frontend chcę pobrać aktualną wersję z backendu, aby pokazać ją użytkownikowi.
- **Kryteria akceptacji:**
  - GIVEN backend działa i baza zawiera wiersz `('version', '0.0.1-SNAPSHOT')` WHEN wołam `GET /api/v1/version` THEN otrzymuję status 200 i body `{"version": "0.0.1-SNAPSHOT"}`
  - GIVEN brak wiersza w DB WHEN wołam endpoint THEN otrzymuję 500 z problem+json zawierającym czytelny komunikat (nie stacktrace)
- **Sprint:** 00
- **Status:** verified

### REQ-004: Widok „Hello World" z wersją
- **Priorytet:** must
- **Opis:** Frontend wyświetla komunikat powitalny i numer wersji aplikacji pobrany z `/api/version`.
- **User story:** Jako użytkownik chcę zobaczyć, że aplikacja działa i na jakiej wersji.
- **Kryteria akceptacji:**
  - GIVEN wszystkie usługi działają WHEN otwieram `http://localhost:<port>/` THEN widzę napis „Rozliczenia — wersja 0.0.1-SNAPSHOT" (lub jakkolwiek zostanie to zredagowane)
  - GIVEN backend zwraca błąd WHEN otwieram stronę THEN widzę czytelny komunikat o błędzie (nie pustą stronę)
- **Sprint:** 00
- **Status:** verified

### REQ-005: E2E test smoke dla Sprintu 0
- **Priorytet:** must
- **Opis:** Automatyczny test end-to-end weryfikujący, że cała ścieżka DB → backend → frontend działa.
- **User story:** Jako zespół chcę mieć jeden test, który udowadnia, że DoD Sprintu 0 jest spełnione.
- **Kryteria akceptacji:**
  - GIVEN uruchomione środowisko k8s WHEN uruchamiam test e2e THEN test otwiera frontend, czyta tekst ze strony i weryfikuje zgodność z wartością z `app_metadata`
- **Sprint:** 00
- **Status:** verified
