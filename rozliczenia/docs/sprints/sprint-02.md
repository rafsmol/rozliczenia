# Sprint 02 — Zadania techniczne

**Data:** 2026-04-27
**Status:** zakończony
**REQ-xxx:** brak (sprint techniczny)

## Plan

Dwa zadania techniczne podjęte bez nowych wymagań domenowych:

1. Rozbudowa `scripts/build-images.sh` o obsługę CI/CD (flagi deploy)
2. Naprawienie wolumenu PostgreSQL — dodanie `subPath: pgdata` do StatefulSet (ADR-006)

## Zrealizowane zadania

### Zadanie 1 — scripts/build-images.sh

Plik: `scripts/build-images.sh`

Dodane flagi:
- `--deploy-app` — build obrazów + `kubectl rollout restart deployment/backend deployment/frontend` + blokujące `kubectl rollout status --timeout=120s`
- `--deploy-db` — `kubectl rollout restart statefulset/postgres` + rollout status (bez buildu)
- `--deploy-app --deploy-db` — build + restart wszystkiego
- bez flag — tylko build (dotychczasowe zachowanie, bez zmian w zachowaniu domyślnym)
- `--help` — usage

Szczegóły implementacji:
- Walidacja obecności `kubectl` i namespace `rozliczenia` przed deploymentem
- Po deployu wyświetlany `kubectl get pods -n rozliczenia`
- `imagePullPolicy: Never` w deploymentach potwierdzony, nie zmieniano

### Zadanie 2 — PostgreSQL PVC subPath (ADR-006)

Plik: `k8s/base/postgres/statefulset.yaml`

Dodano `subPath: pgdata` do `volumeMounts` PostgreSQL, eliminując kolizję z katalogiem `lost+found` na systemach plików ext4 (OrbStack). Decyzja udokumentowana w ADR-006.

ADR: `docs/decisions/ADR-006-postgres-pvc-subpath.md` — status: accepted.

Procedura migracji istniejącego PVC (skalowanie do 0, usunięcie PVC, ponowne apply) opisana była w `rafal-todo.md` — do wykonania ręcznie przez właściciela.

## Retro

**Co poszło dobrze:**
- Oba zadania techniczne jasno zdefiniowane przed implementacją
- ADR-006 istniał przed implementacją — archetyp dobrej praktyki
- Zmiana skryptu nieinwazyjna — domyślne zachowanie bez flag niezmienione

**Co można poprawić:**
- Sprint techniczny bez testów automatycznych dla skryptu bash — akceptowalne dla infrastruktury, ale warto rozważyć prosty smoke test w przyszłości
- Migracja PVC pozostaje jako krok ręczny dla właściciela

## Otwarte po sprincie

Bez zmian — patrz sekcja 9 CLAUDE.md.
