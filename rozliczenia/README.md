# Rozliczenia

Projekt finansowy do rozliczeń. **Cel: nauka pracy z agentami AI (Claude Code) w realnym projekcie.**

## Stack

- Backend: Java 25 + Spring Boot 3.x, Gradle (Kotlin DSL)
- Frontend: Angular (najnowszy stabilny), TypeScript, signals
- DB: PostgreSQL 16 + Flyway
- Web: nginx (serwuje SPA, proxy do backendu)
- Orchestration: Kubernetes (lokalnie OrbStack)
- AI: Claude Code z subagentami

## Jak zacząć (dla właściciela projektu)

### 0. Wymagania wstępne (już masz)

- Java 25, Node.js (via fnm), IntelliJ IDEA, OrbStack, Claude Code

### 1. Otwórz projekt w Claude Code

```bash
cd /Users/rafalsmolarek/development/projects/rozliczenia
claude
```

Claude Code automatycznie wczyta `CLAUDE.md` i zobaczy subagentów w `.claude/agents/`.

### 2. Zainicjuj git (jeszcze nie zrobione)

```bash
git init
git add -A
git commit -m "chore: project bootstrap — CLAUDE.md, agents, docs"
```

### 3. Odpal Sprint 0

W Claude Code napisz:

> Jesteśmy w Sprincie 0 zgodnie z `docs/sprints/sprint-00.md`. Zacznij od Kroku 1 — poproszę analyst, żeby potwierdził ze mną wymagania REQ-001..005 (są w `docs/requirements.md`). Potem idziemy do Kroku 2 (architect, ADR-001), potem backend-dev, frontend-dev, k8s, tester, context-keeper. Po każdym kroku daj mi krótki raport i czekaj na moje OK.

To jedno zdanie wystarczy, żeby ruszyć. Główny agent Claude Code będzie delegował do subagentów w odpowiedniej kolejności.

### 4. Twoja rola w sprincie

- Odbierasz każdy krok (OK/zmień coś).
- Dokładasz nowe wymagania w trakcie — analyst je wpisze do `docs/requirements.md`.
- Pod koniec sprintu sprawdzasz, czy Hello World działa na OrbStack.

## Struktura

```
CLAUDE.md                  # kontekst projektu (czytany automatycznie)
.claude/agents/            # 6 subagentów
.claude/commands/          # własne slash-commands
docs/                      # architektura, wymagania, ADR, sprinty, słownik
backend/                   # Java/Spring Boot (do wygenerowania przez backend-dev w Sprincie 0)
frontend/                  # Angular (do wygenerowania przez frontend-dev w Sprincie 0)
db/migrations/             # Flyway
k8s/                       # manifesty kubernetes
```

## Agenci

| Agent | Rola |
|---|---|
| `analyst` | Wymagania (REQ-xxx), user stories, DoD |
| `architect` | Decyzje techniczne, ADR, diagramy |
| `backend-dev` | Java/Spring Boot, DB, migracje, testy backendu |
| `frontend-dev` | Angular, nginx, testy frontendu |
| `tester` | Test plan, integracyjne, e2e, weryfikacja DoD |
| `context-keeper` | Aktualność `CLAUDE.md` i docs |

## Pomocnicze slash-commands

W Claude Code:

- `/sprint-start <N>` — skrót do odpalenia kolejnego sprintu
- `/sprint-close <N>` — weryfikacja DoD i zamknięcie sprintu
- `/context-sync` — wymuszenie aktualizacji `CLAUDE.md` przez context-keeper

Definicje: `.claude/commands/`.
