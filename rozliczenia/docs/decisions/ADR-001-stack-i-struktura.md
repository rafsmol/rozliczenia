# ADR-001 — Stack i struktura projektu

- **Data:** 2026-04-19
- **Status:** accepted
- **Decydenci:** Rafał Smołarek (właściciel), Claude Code (architect)

## Kontekst

Projekt „Rozliczenia" startuje od zera jako aplikacja finansowa budowana iteracyjnie w małych sprintach. Właściciel jednocześnie uczy się pracy z agentami AI. Potrzebujemy jawnie zapisanych decyzji o stacku, żeby:

1. Każdy agent (backend-dev, frontend-dev, tester) pracował na tych samych założeniach.
2. Przyszłe zmiany były świadomie konfrontowane z tymi decyzjami.
3. Kod był spójny i nie wymagał refaktoringu po pierwszych iteracjach.

Sprint 0 definiuje fundament: środowisko developerskie na k8s, endpoint wersji i minimalny frontend. Wszystkie decyzje poniżej muszą być podjęte przed Krokiem 3 (backend-dev).

## Decyzje

### 1. Język i runtime backendu: Java 25 LTS + Spring Boot 3.x

**Wybór:** Java 25 LTS jako platforma, Spring Boot 3.x jako framework aplikacyjny.

**Uzasadnienie:**
- Java 25 to LTS — przewidywalne wsparcie, brak presji migracji w trakcie nauki projektu.
- Spring Boot 3.x jest de facto standardem dla nowych projektów Java w środowiskach enterprise; dobra znajomość w ekosystemie agentów AI.
- Spring Boot 3.x wymaga Javy 17+, więc Java 25 jest w pełni kompatybilna.
- Actuator (healthchecks `/actuator/health`) gotowy out-of-the-box — potrzebny dla k8s liveness/readiness probes.

**Alternatywy rozważane:**
- **Kotlin + Spring Boot** — bardziej zwięzły kod, ale wyższy próg dla początku projektu; może być rozważony w późniejszym ADR jeśli właściciel zdecyduje.
- **Quarkus / Micronaut** — szybszy start JVM, lepsza integracja z GraalVM, ale mniejszy ekosystem i mniej znane agentom; YAGNI na etapie nauki.
- **Node.js / Go** — całkowita zmiana stacku; odrzucone, właściciel zdefiniował Java jako wymaganie.

---

### 2. Build tool backendu: Gradle z Kotlin DSL

**Wybór:** Gradle z Kotlin DSL (`build.gradle.kts`, `settings.gradle.kts`, `gradle/libs.versions.toml`).

**Uzasadnienie:**
- Kotlin DSL daje type-safety w buildscripcie — autocomplete w IntelliJ IDEA, błędy kompilacji zamiast błędów w runtime builda.
- Version Catalog (`libs.versions.toml`) to jeden centralny rejestr wersji zależności — czytelny i łatwy do aktualizacji.
- Gradle jest szybszy od Mavena (incremental build, build cache) — ważne przy iteracyjnym rozwijaniu z agentami.

**Alternatywy rozważane:**
- **Maven** — szeroko znany, XML-owy, ale wolniejszy i mniej ekspresywny; odrzucony na korzyść Gradle.
- **Gradle z Groovy DSL** — odrzucony, bo Kotlin DSL jest kierunkiem preferowanym przez Gradle Inc. i daje lepsze wsparcie IDE.

---

### 3. Frontend: Angular (najnowszy stabilny), standalone components, signals

**Wybór:** Angular najnowszy stabilny, architektura standalone components (bez NgModules), state lokalny przez signals.

**Uzasadnienie:**
- Angular to silnie typowany framework z TypeScriptem out-of-the-box — zgodny z podejściem właściciela do quality-first.
- Standalone components to aktualny kierunek Angulara (od v17 domyślny) — mniej boilerplate, prostszy mental model.
- Signals (stabilne od Angular 17) zastępują RxJS dla prostego stanu lokalnego — czytelniejszy kod, mniejsza krzywa uczenia dla agentów.
- NgRx odrzucony świadomie (patrz punkt poniżej).

**Alternatywy rozważane:**
- **React + Vite** — popularniejszy ekosystem, ale mniej opiniotwórczy (więcej decyzji do podjęcia nt. state managementu, routingu itp.); odrzucony.
- **Vue 3** — prostszy do nauki, ale mniejsze doświadczenie agentów; odrzucony.
- **NgRx** — odrzucony jako YAGNI na Sprint 0; powrót do decyzji gdy pojawi się realna potrzeba globalnego stanu (cross-feature state sharing lub complex async flows).

---

### 4. Baza danych: PostgreSQL 16+

**Wybór:** PostgreSQL 16+ jako jedyna relacyjna baza danych projektu.

**Uzasadnienie:**
- Postgres to de facto standard dla aplikacji finansowych — ACID, silne typy, wsparcie dla JSONB gdy potrzeba schematów hybrydowych.
- Wersja 16+ wspiera nowsze typy i optymalizacje; kompatybilna z JDBC 42.x i Hibernate 6.x (używanym przez Spring Boot 3.x).
- Dobrze znana przez agentów, bardzo dobra integracja z Testcontainers (testy integracyjne).

**Alternatywy rozważane:**
- **MySQL/MariaDB** — popularny, ale gorszy dla typów finansowych (zaokrąglenia DECIMAL, brak niektórych typów); odrzucony.
- **H2 in-memory** — tylko do testów jednostkowych jeśli konieczne; nie jako produkcyjna BD. W testach integracyjnych używamy Testcontainers z prawdziwym Postgresem.
- **MongoDB** — nierelacyjny; nie pasuje do aplikacji finansowych z silnymi powiązaniami; odrzucony.

---

### 5. Migracje bazy danych: Flyway

**Wybór:** Flyway do wersjonowania schematu DB. Migracje w `db/migrations/V<N>__<opis>.sql`. Auto-DDL Hibernate (`spring.jpa.hibernate.ddl-auto`) wyłączone w runtime (dopuszczalne `create-drop` tylko w testach).

**Uzasadnienie:**
- Flyway daje deterministyczne, odtwarzalne migracje — kluczowe dla audytowalności w projekcie finansowym.
- Skrypty SQL są czytelne, niezależne od frameworka ORM — mogą być przeglądane i audytowane bez znajomości Javy.
- Migracje w `db/migrations/` poza `backend/` — dostępne niezależnie od kodu backendu (np. dla DBA lub skryptów CI).
- Auto-DDL Hibernate wyłączone w runtime eliminuje ryzyko niezamierzonych zmian schematu na środowiskach wyższych.

**Alternatywy rozważane:**
- **Liquibase** — bardziej rozbudowany (XML/YAML/JSON changelogi), ale zbędna złożoność na etapie projektu; Flyway SQL-first jest prostszy.
- **Auto-DDL Hibernate** — wygodne w fazie prototypu, ale nie do przyjęcia dla projektu finansowego; odrzucone kategorycznie.

---

### 6. Serwer webowy i proxy: nginx

**Wybór:** nginx jako serwer dla statycznych plików Angulara i reverse proxy dla `/api/*` do backendu.

**Uzasadnienie:**
- Jeden pod obsługuje i SPA i proxy — prostota topologii na Sprint 0.
- nginx jest sprawdzony, lekki, konfigurowalny przez plik `nginx.conf` wersjonowany w repo.
- Fallback SPA (`try_files $uri $uri/ /index.html`) działa out-of-the-box.
- Proxy `/api/*` → `backend-service:8080` eliminuje problemy CORS na frontendzie — Angular i backend są z perspektywy przeglądarki tym samym originem.

**Alternatywy rozważane:**
- **Caddy** — automatyczny TLS, prostszy config, ale mniej znany agentom; odrzucony na rzecz nginx.
- **Osobny ingress controller (Traefik/Nginx Ingress)** — właściwe rozwiązanie dla produkcji, ale zbędna złożoność w Sprint 0; do rozważenia w późniejszym sprincie.
- **Bezpośredni dostęp do backendu z frontendu + CORS** — odrzucone; dodaje konfigurację CORS po obu stronach i komplikuje topology.

---

### 7. Orkiestracja: Kubernetes (OrbStack lokalnie) + kustomize

**Wybór:** Kubernetes jako środowisko docelowe już od Sprint 0. Lokalnie OrbStack. Manifesty zarządzane przez kustomize (`kubectl apply -k`). Struktura: `k8s/base/` + `k8s/overlays/dev/`.

**Uzasadnienie:**
- Praca na k8s od początku eliminuje "works on my machine" — środowisko dev jest jak najbliżej produkcji.
- kustomize jest wbudowany w kubectl (od 1.14) — brak dodatkowego narzędzia; overlay dev może nadpisywać zasoby bez duplikowania YAML-a.
- OrbStack na macOS daje lekki lokalny klaster k8s bez overhead Docker Desktop.

**Alternatywy rozważane:**
- **Docker Compose** — prostszy do startu, ale tworzy rozbieżność dev-prod; odrzucony świadomie — projekt jest o nauce k8s.
- **Helm** — bardziej dojrzały templating, ale wyższy próg i konieczność instalacji dodatkowego narzędzia; kustomize wystarczy na obecnym etapie.
- **Kind / Minikube** — alternatywy dla OrbStack; OrbStack wybrany przez właściciela (macOS native).

---

### 8. Architektura backendu: hexagonal (ports & adapters)

**Wybór:** Hexagonal architecture z czterema pakietami: `domain`, `application`, `infrastructure`, `api`. Zależności jednokierunkowe: `api` → `application` → `domain`; `infrastructure` implementuje porty z `domain`.

**Uzasadnienie:**
- `domain` niezależny od Springa — testowalny jednostkowo bez kontekstu aplikacyjnego.
- Porty (interfejsy) w `domain` izolują logikę biznesową od szczegółów technicznych (JPA, HTTP, zewnętrzne API).
- Prosta zasada: jeśli zmieniam ORM lub framework HTTP, nie dotykam `domain` ani `application`.
- Na Sprint 0 ta struktura jest prosta — jeden use-case (`GetVersion`). Płaci się małym overhead strukturalnym, zysk pojawi się od Sprint 1.

**Alternatywy rozważane:**
- **Layered architecture (Controller → Service → Repository)** — prościej na start, ale mocno sprzężone warstwy; odrzucone, bo refaktoring do hexagonal boli bardziej niż wdrożenie od razu.
- **Vertical slices (CQRS od razu)** — zbędna złożoność na tym etapie; YAGNI.

---

### 9. Wersjonowanie API: prefix `/api/v1/` w URL

**Wybór:** Wszystkie endpointy REST pod prefiksem `/api/v1/`. Endpoint wersji: `GET /api/v1/version`.

**Uzasadnienie:**
- Decyzja właściciela: zachowanie możliwości zmiany wersji API bez breaking change dla klientów.
- URL versioning jest najprostszy do zrozumienia i debugowania (widoczny w logach, curl-u, przeglądarce).
- Prefix `/api/` pozwala nginxowi jednoznacznie kierować ruch do backendu bez kolizji z routingiem Angulara.

**Alternatywy rozważane:**
- **Header versioning (`Accept: application/vnd.rozliczenia.v1+json`)** — bardziej RESTful purystycznie, ale trudniejszy do proxy i debugowania; odrzucony.
- **Brak wersjonowania** — prosto na start, ale zmiana API w przyszłości = breaking change; odrzucone.

---

### 10. Monorepo

**Wybór:** Jeden repozytory Git z katalogami `backend/`, `frontend/`, `db/migrations/`, `k8s/`.

**Uzasadnienie:**
- Na tym etapie projektu monorepo znacznie upraszcza pracę agentów — jeden checkout, jedna historia zmian.
- Migracje DB, manifesty k8s i kod aplikacji są wersjonowane razem — brak problemu synchronizacji wersji między repozytoriami.
- Nx lub Turborepo nie są potrzebne — projekt jest mały, build times nie są problemem.

**Alternatywy rozważane:**
- **Osobne repozytoria (backend-repo, frontend-repo)** — komplikuje koordynację zmian cross-cutting; odrzucone.
- **Nx monorepo** — użyteczny przy dużej liczbie pakietów; YAGNI.

---

## Konsekwencje

### Pozytywne
- Stack jest w pełni zdefiniowany — każdy agent może pracować autonomicznie bez pytania o technologię.
- Hexagonal backend od razu umożliwia testy jednostkowe domeny bez Springa.
- kustomize + OrbStack = środowisko dev maksymalnie zbliżone do produkcji od dnia 0.
- URL versioning (`/api/v1/`) daje przestrzeń do ewolucji API.
- Flyway + brak auto-DDL = bezpieczna baza dla projektu finansowego.
- Signals zamiast NgRx = mniej kodu, mniejsza krzywa uczenia dla agentów frontendowych.

### Negatywne / kompromisy
- Hexagonal architecture wymaga nieco więcej plików i interfejsów na start — mały overhead w Sprint 0 (tylko jeden use-case).
- Java 25 LTS — wersja nowa, potencjalnie mniejsza liczba gotowych przykładów w sieci (choć Spring Boot 3.x wspiera ją w pełni).
- k8s od Sprint 0 — wyższy próg wejścia niż Docker Compose, ale to jest świadoma decyzja edukacyjna właściciela.
- Brak NgRx może wymagać późniejszego ADR jeśli stan globalny frontendu stanie się złożony (cross-feature sharing).

## Linki

- Wymagania dotknięte: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005
- Powiązane ADR: brak (pierwsze ADR)
- Sprint: 00
