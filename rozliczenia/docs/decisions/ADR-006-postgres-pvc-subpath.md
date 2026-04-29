# ADR-006 — PostgreSQL PVC z subPath: pgdata

- **Data:** 2026-04-26
- **Status:** accepted
- **Autor:** architect

## Kontekst

StatefulSet PostgreSQL w `k8s/base/postgres/statefulset.yaml` używa `volumeClaimTemplates` z PVC o rozmiarze 1 Gi.
Aktualny `volumeMounts` montuje PVC bezpośrednio pod `/var/lib/postgresql/data`:

```yaml
volumeMounts:
  - name: postgres-data
    mountPath: /var/lib/postgresql/data
```

Obraz `postgres:16-alpine` wymaga, żeby katalog docelowy był albo pusty, albo zawierał już poprawnie zainicjalizowany klaster PG.
Na systemach plików ext4 (a OrbStack używa ext4 dla lokalnych wolumenów) podczas tworzenia PVC w katalogu głównym wolumenu pojawia się katalog `lost+found`, który PG traktuje jako nieczysty katalog — inicjalizacja może zawieść lub zachować się nieokreślenie.

Dodanie `subPath: pgdata` powoduje, że PG zapisuje dane do podkatalogu `pgdata` wewnątrz PVC, a nie bezpośrednio w root. Katalog `lost+found` pozostaje w root wolumenu i jest niewidoczny dla PG.

Dodatkowy kontekst: środowisko docelowe to OrbStack (lokalny k8s na macOS), nie ma zewnętrznego StorageClass — PVC jest obsługiwany przez lokalny provisioner OrbStack.

## Decyzja

Dodajemy `subPath: pgdata` do `volumeMounts` dla kontenera PostgreSQL:

```yaml
volumeMounts:
  - name: postgres-data
    mountPath: /var/lib/postgresql/data
    subPath: pgdata
```

Zmiana dotyczy wyłącznie `k8s/base/postgres/statefulset.yaml`.

## Konsekwencje

### Pozytywne

- Eliminujemy ryzyko kolizji z `lost+found` na ext4 — deterministyczna inicjalizacja PG.
- Dane PG przeżywają usunięcie poda i jego ponowne uruchomienie (PVC pozostaje).
- PVC przeżywa `kubectl delete pod postgres-0` oraz `kubectl rollout restart statefulset/postgres`.
- Możliwość podejrzenia root PVC (katalog `pgdata/` obok ewentualnych innych katalogów) z poda debugowego bez przerywania pracy PG.
- Backup staje się trivialny: snapshot PVC lub `kubectl cp` z poda — dane są w jednym podkatalogu.

### Negatywne / kompromisy

- Jeśli PVC już istnieje i zawiera dane w root (bez subPath), dodanie `subPath: pgdata` sprawi, że PG nie zobaczy starych danych — zainicjalizuje nowy klaster. Wymaga procedury migracji opisanej poniżej.
- Usunięcie StatefulSet przez `kubectl delete statefulset postgres` NIE usuwa PVC automatycznie (to cecha StatefulSet, nie bug). PVC trzeba usunąć ręcznie jeśli chcemy czyste środowisko.

## Alternatywy rozważone

- **Bez subPath (obecny stan)** — ryzyko `lost+found`, dane przeżywają restart poda ale nie są izolowane od root PVC; odrzucone.
- **emptyDir** — dane nie przeżywają restartu poda; kategorycznie odrzucone dla środowiska deweloperskiego z realnymi danymi.
- **hostPath** — dane leżą bezpośrednio na węźle, brak abstrakcji PVC, problemy z uprawnieniami; odrzucone.

## Linki

- Wymagania dotknięte: SHOULD z `docs/architecture.md` sekcja 9 (tech debt)
- Powiązane ADR: ADR-001 (stack — PostgreSQL, k8s)
- Sprint: 02
