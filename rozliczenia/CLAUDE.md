# Projekt: Rozliczenia

> **Ten plik to „pamięć długoterminowa" projektu.** Claude Code czyta go automatycznie przy każdej sesji.
> Opiekunem tego pliku jest agent `context-keeper`. Po każdym znaczącym zdarzeniu (nowy sprint, decyzja architektoniczna, zmiana stacku) trzeba go zaktualizować.

---

## 1. Cel projektu

Aplikacja finansowa do rozliczeń. **Główny cel właściciela: nauka pracy z agentami AI w rzeczywistym projekcie** — iteracyjny rozwój w małych sprintach, odbiory funkcjonalne, rozbudowywane wymagania.

## 2. Stan aktualny

- **Faza:** Sprint 0 zakończony — REQ-001..005 verified, oczekuje na deploy na OrbStack
- **Data ostatniej aktualizacji:** 2026-04-20
- **Numer wersji aplikacji:** 0.0.1-SNAPSHOT

### Co zostało zaimplementowane w Sprint 0

- Backend: Spring Boot, endpoint `GET /api/v1/version`, migracje Flyway, testy z Testcontainers, Dockerfile multi-stage (fix: `libs.versions.toml` kopiowany poza WORKDIR `/app` dla zgodności z Gradle 9 auto-discovery)
- Frontend: Angular 19, standalone components, signals, `VersionComponent` + `VersionService`, testy jednostkowe, Dockerfile multi-stage z nginx-unprivileged; `package-lock.json` wygenerowany
- Kubernetes: manifesty kustomize (`k8s/base/` + `k8s/overlays/dev/`), namespace `rozliczenia`, StatefulSet postgres, Deployment backend + frontend, pgAdmin (`k8s/base/pgadmin/` + `k8s/overlays/dev/pgadmin-ingress.yaml`, dostępny pod `http://pgadmin.rozliczenia.orb.local`)
- Skrypty dev: `scripts/start-dev.sh`, `scripts/stop-dev.sh` (stop zostawia PVC z danymi), `scripts/build-images.sh` (sprawdza obecność `package-lock.json`)
- Dokumentacja: `README-dev.md` — instrukcja środowiska deweloperskiego
- Testy e2e: Playwright (`tests/e2e/smoke.spec.ts`) — napisane, wymagają ręcznego uruchomienia na OrbStack
- Code-review: 7 uwag MUST naprawionych przed przejściem do kolejnych kroków

## 3. Stack technologiczny

| Warstwa | Technologia | Wersja |
|---|---|---|
| Backend | Java + Spring Boot | Java 25 LTS, Spring Boot 3.x |
| Build backend | Gradle z Kotlin DSL | najnowszy stabilny |
| Frontend | Angular + TypeScript | najnowszy stabilny (standalone components, signals) |
| Node (dev) | Node.js via fnm | LTS |
| Baza danych | PostgreSQL | 16+ |
| Migracje DB | Flyway | wersja kompatybilna ze Spring Boot 3.x |
| Serwer webowy | nginx (serwuje Angular + proxy do backendu) | stable |
| Orchestration | Kubernetes (lokalnie OrbStack) | aktualny |
| IDE | IntelliJ IDEA | — |
| VCS | git | — |
| AI | Claude Code z subagentami | — |

## 4. Struktura repozytorium (monorepo)

```
/rozliczenia
├── CLAUDE.md                   # ten plik — kontekst projektu
├── README.md                   # instrukcja uruchomienia dla właściciela
├── .gitignore
├── .claude/
│   ├── agents/                 # definicje subagentów
│   └── commands/               # własne slash-commands
├── docs/
│   ├── architecture.md         # diagramy, decyzje architektoniczne wysokopoziomowe
│   ├── requirements.md         # lista wymagań (rozbudowywana sprint po sprincie)
│   ├── glossary.md             # słownik pojęć domenowych
│   ├── decisions/              # ADR — Architecture Decision Records
│   └── sprints/                # planowanie i retro każdego sprintu
├── backend/                    # Spring Boot, Gradle Kotlin DSL
├── frontend/                   # Angular
├── db/
│   └── migrations/             # skrypty Flyway (V1__init.sql, ...)
└── k8s/
    ├── base/                   # manifesty bazowe
    └── overlays/               # overlay dev (OrbStack) / prod
```

## 5. Konwencje

### Git
- Branch main jest chroniony (konceptualnie — decyzje merge podejmuje właściciel)
- Praca na branchach `sprint-NN/<typ>/<opis>`, np. `sprint-00/backend/version-endpoint`
- Commity w Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`
- Każdy sprint kończy się tagiem `sprint-NN-end`

### Kod
- **Backend:** package base `com.rozliczenia`, warstwy `domain`, `application`, `infrastructure`, `api` (hexagonal/ports-and-adapters)
- **Frontend:** Angular standalone components, feature folders, signals do stanu lokalnego
- **DB:** snake_case dla tabel i kolumn, klucz główny zawsze `id BIGINT GENERATED ALWAYS AS IDENTITY`
- **Testy:** backend `backend/src/test`, frontend `*.spec.ts`, testy integracyjne z Testcontainers
- Każda zmiana kodu MUSI mieć test (jednostkowy lub integracyjny)

### Wymagania
- Każde wymaganie ma ID `REQ-XXX` i trafia do `docs/requirements.md`
- Każda znacząca decyzja techniczna to ADR w `docs/decisions/ADR-NNN-tytul.md`
- Plan sprintu w `docs/sprints/sprint-NN.md`, retro w tym samym pliku po zakończeniu

## 6. Agenci projektu

Szczegółowe definicje w `.claude/agents/`. Krótki przegląd:

| Agent | Rola |
|---|---|
| `architect` | Decyzje architektoniczne, ADR, spójność stacku, diagramy C4 |
| `analyst` | Tłumaczenie potrzeb właściciela na wymagania (REQ-xxx), user story, DoD |
| `backend-dev` | Implementacja Java/Spring Boot, migracje DB, testy |
| `frontend-dev` | Implementacja Angular, UX, testy frontendu |
| `tester` | Test plan, testy integracyjne, e2e, weryfikacja DoD |
| `context-keeper` | Pilnuje aktualności CLAUDE.md, docs/, słownika pojęć |
| `code-reviewer` | Przegląd kodu: czystość, czytelność, jakość (nie implementuje — tylko raportuje) |

## 7. Słownik domenowy (seed — rozbudowywany przez analyst/context-keeper)

- **Rozliczenie** — dokument finansowy wiążący strony transakcji; szczegóły do dodefiniowania w Sprincie 1+.
- **Wersja aplikacji** — metadana przechowywana w tabeli `app_metadata`, odczytywana przez backend, prezentowana na frontendzie.

## 8. Zasady pracy z agentami (ważne dla głównego Claude Code)

1. **Nie pomijaj analityka.** Nawet dla prostych zmian — analyst zapisuje wymaganie, a potem można iść dalej.
2. **Architekt przed dużymi zmianami.** Nowa biblioteka, zmiana wzorca, nowy moduł = najpierw ADR.
3. **Tester ma prawo weta.** Bez testów nie ma DoD.
4. **Context-keeper na koniec każdego sprintu.** Aktualizuje CLAUDE.md, słownik, stan.
5. **Raport zamiast „zrobione".** Każdy subagent po swojej pracy zwraca krótkie podsumowanie: co zrobił, gdzie, co dalej.
6. **Pytaj właściciela tylko o rzeczy których nie da się samodzielnie rozstrzygnąć.** Decyzje techniczne wewnętrzne — agenci między sobą.

## 9. Historia sprintów

| Sprint | Zakres | Status | Data zamknięcia |
|---|---|---|---|
| 00 | Hello World — DB + backend + frontend + nginx + k8s, endpoint `/api/v1/version`, pgAdmin, skrypty dev | zakończony — REQ-001..005 verified | 2026-04-20 |

## 10. Otwarte pytania / TODO kontekstowe

- Jakie są konkretne procesy biznesowe „rozliczenia"? — do spisania przez analyst w Sprincie 1
- Autentykacja/autoryzacja — Sprint 2+
- Modele domenowe (rozliczenie, strona, dokument) — Sprint 1
- **[Techdebt — Sprint 1]** Brak integracyjnego testu ścieżki błędu 500 dla `GET /api/v1/version` (gdy brak rekordu w DB)
- **[SHOULD z code-review — Sprint 1]** `securityContext` dla podów backend i postgres w k8s (runAsNonRoot, readOnlyRootFilesystem)
- **[SHOULD z code-review — Sprint 1]** `securityContext` dla poda pgAdmin w k8s
- **[SHOULD z code-review — Sprint 1]** `protected` dla pól signals w `VersionComponent` (Angular)
- **[SHOULD z code-review — Sprint 1]** Security headers w nginx.conf (X-Frame-Options, CSP, itp.)
- **[SHOULD z code-review — Sprint 1]** `subPath: pgdata` dla volumeMount PostgreSQL PVC (izolacja danych w wolumenie)
- **[SHOULD — Sprint 1]** Rozważyć `toSignal()` zamiast ręcznego `.subscribe()` w Angular `VersionService`
