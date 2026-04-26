# ADR-004 — Lokalizacja reguł biznesowych zmiany statusu wyciągu

- **Data:** 2026-04-20
- **Status:** accepted
- **Autor:** architect

## Kontekst

Wyciąg bankowy przechodzi przez stany W → Z lub W → X (jednostronnie nieodwracalne). Zmiana statusu przenoszona jest kaskadowo na wszystkie pozycje wyciągu. Musimy zdecydować, gdzie siedzą reguły "można zmienić status tylko z W" — w klasie domenowej czy w serwisie aplikacyjnym. Decyzja wpływa na testowalność, czytelność i zgodność z hexagonal architecture z ADR-001.

## Decyzja

### 1. Reguły przejścia statusu siedzą w klasie domenowej `BankStatement`

Klasa domenowa `BankStatement` (record lub klasa w `domain`) posiada metody `approve()` i `cancel()` wykonujące walidację stanu i zwracające nowy stan (lub rzucające wyjątek domenowy).

```java
// domain/BankStatement.java (przykład sygnatury)
public BankStatement approve() {
    if (this.status != StatementStatus.W) {
        throw new InvalidStatementStatusException(this.id, this.status, StatementStatus.Z);
    }
    return new BankStatement(/* ... */ StatementStatus.Z);
}
```

Metody domenowe rzucają `InvalidStatementStatusException` — wyjątek zdefiniowany w `domain`, bez zależności od Springa.

Uzasadnienie: reguła "zmiana tylko z W" to logika biznesowa, nie techniczna. Umieszczenie jej w domenie zapewnia, że nie da się obejść reguły pomijając serwis aplikacyjny. Domena jest testowalna jednostkowo bez kontekstu Springa.

### 2. Serwis aplikacyjny orkiestruje — nie waliduje statusu

`BankStatementService` w `application`:
1. Ładuje encję przez port repozytorium.
2. Mapuje encję na obiekt domenowy `BankStatement`.
3. Wywołuje `bankStatement.approve()` lub `bankStatement.cancel()` — wyjątek domenowy propaguje się naturalnie.
4. Kaskaduje zmianę statusu na pozycje: ładuje wszystkie `StatementItem` dla wyciągu, wywołuje ich aktualizację.
5. Persystuje zmiany przez port repozytorium.

Serwis aplikacyjny nie ma kodu `if (status != W)` — ta odpowiedzialność należy wyłącznie do domeny.

### 3. Kaskada statusu pozycji przez serwis, nie przez JPA Cascade

Zmiana statusu pozycji realizowana przez explicite zapytanie UPDATE w repozytorium:
```
statementItemPort.updateStatusForStatement(statementId, newStatus)
```

Nie używamy `CascadeType.ALL` ani `@OneToMany` z cascade w encji wyciągu.

Uzasadnienie: JPA cascade jest magiczne i trudne do debugowania w złożonych agregach. Explicite metoda w porcie jest czytelna, testowalna i generuje jedno zapytanie UPDATE zamiast N zapytań per pozycja (ważne przy wyciągach z wieloma pozycjami).

### 4. Wyjątki domenowe w pakiecie `domain`

- `InvalidStatementStatusException(Long statementId, StatementStatus current, StatementStatus attempted)` — rzucany przez metody domenowe i przez serwis przy próbie edycji wyciągu o statusie != W.
- `StatementNotFoundException(Long id)` — rzucany przez serwis gdy wyciąg nie istnieje w DB.
- `ContractorNotFoundException(Long id)` — rzucany przez serwis gdy kontrahent nie istnieje.

Wszystkie bez zależności od Springa. Mapowanie na kody HTTP w `GlobalExceptionHandler` w `api`.

## Konsekwencje

### Pozytywne
- Reguły domenowe są testowalne jednostkowo bez Spring kontekstu — szybkie testy, czytelne przypadki testowe.
- Niemożność obejścia reguły statusu poza klasą domenową — integralność modelu jest zagwarantowana w jednym miejscu.
- Kaskada przez explicite port = jedno zapytanie UPDATE zamiast N.
- Wyjątki domenowe bez Springa = `domain` pozostaje czyste.

### Negatywne / kompromisy
- Wymaga mapowania między encją JPA a obiektem domenowym w serwisie aplikacyjnym — dodatkowy kod mappera.
- Kaskada przez port wymaga dodatkowej metody w interfejsie `StatementItemPort`.
- Nieco więcej klas niż w podejściu "wszystko w serwisie".

## Alternatywy rozważone

- **Reguły statusu w serwisie aplikacyjnym** — możliwe, prostsze na start, ale domena staje się anemiczna (tylko dane, zero zachowania). Narusza DDD, utrudnia testy domenowe. Odrzucone.
- **`CascadeType.ALL` + `@OneToMany` w encji** — "magiczne" zachowanie, trudne do debugowania, generuje N+1 zapytań przy kaskadzie statusu. Odrzucone.
- **Encja JPA jako obiekt domenowy** — zbyt mocne sprzężenie domeny z JPA; narusza hexagonal architecture z ADR-001. Odrzucone.

## Linki

- Wymagania dotknięte: REQ-008, REQ-009, REQ-016
- Powiązane ADR: ADR-001, ADR-002, ADR-003
- Sprint: 01a
