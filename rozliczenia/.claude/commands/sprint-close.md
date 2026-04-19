---
description: Weryfikuj DoD i zamknij sprint o podanym numerze
argument-hint: <numer sprintu, np. 00>
---

Zamykamy Sprint $1.

1. Wywołaj subagenta `tester` — niech przejdzie przez Test plan w `docs/sprints/sprint-$1.md`, uruchomi testy, zweryfikuje każde REQ i oznaczy status w `docs/requirements.md`.
2. Jeśli tester zwróci „nie można zamknąć" — zatrzymaj się, pokaż właścicielowi co jest nie tak, poczekaj na decyzję.
3. Jeśli tester zwróci „można zamknąć" — wywołaj `context-keeper`, żeby zaktualizował `CLAUDE.md` (faza, historia sprintów, data, wersja) i retro w `docs/sprints/sprint-$1.md`.
4. Zaproponuj właścicielowi commit + tag `sprint-$1-end`.
