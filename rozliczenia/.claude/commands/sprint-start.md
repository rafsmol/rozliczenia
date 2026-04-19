---
description: Rozpocznij sprint o podanym numerze zgodnie z docs/sprints/sprint-NN.md
argument-hint: <numer sprintu, np. 01>
---

Rozpoczynamy Sprint $1.

1. Przeczytaj `docs/sprints/sprint-$1.md` (jeśli nie istnieje — utwórz go z szablonu podobnego do sprint-00.md, ale zakres pusty do ustalenia).
2. Wywołaj subagenta `analyst`, żeby zebrał/potwierdził wymagania dla tego sprintu z właścicielem.
3. Po akceptacji wymagań wywołaj `architect` — jeśli potrzeba nowego ADR.
4. Dalej wykonaj zadania zgodnie z planem w `docs/sprints/sprint-$1.md`, delegując do właściwych subagentów.
5. Po każdym kroku zwróć właścicielowi krótki raport i czekaj na OK.
