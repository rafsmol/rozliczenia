# Sprint 01 — Rejestracja wyciągów bankowych

> **Status:** planowanie
> **Data otwarcia:** 2026-04-20
> **Autor planu:** analyst
> **Podział:** Sprint 01a (backend + DB) / Sprint 01b (frontend)

---

## Cel sprintu

Dostarczyć działający moduł rejestracji wyciągów bankowych: model danych, pełne REST API (wyciągi, pozycje, kontrahenci) z pokryciem testowym, a następnie trzy ekrany frontendowe z nawigacją boczną.

---

## Podział na Sprint 01a i Sprint 01b

Zakres podzielony na dwa mini-sprinty realizowane sekwencyjnie. Sprint 01b zaczyna się po zakończeniu i weryfikacji 01a.

### Sprint 01a — Backend i baza danych

| REQ | Tytuł | Priorytet |
|---|---|---|
| REQ-006 | Model danych — wyciąg bankowy | must |
| REQ-007 | Model danych — pozycja wyciągu i kontrahent | must |
| REQ-008 | API — zarządzanie wyciągami (CRUD + zmiany statusu) | must |
| REQ-009 | API — zarządzanie pozycjami wyciągu | must |
| REQ-010 | API — zarządzanie kontrahentami | must |
| REQ-016 | Testy — backend wyciągów i kontrahentów | must |

### Sprint 01b — Frontend

| REQ | Tytuł | Priorytet |
|---|---|---|
| REQ-011 | Frontend — nawigacja boczna | must |
| REQ-012 | Frontend — lista wyciągów z wyszukiwaniem | must |
| REQ-013 | Frontend — formularz tworzenia i edycji wyciągu | must |
| REQ-014 | Frontend — szczegóły wyciągu (inline edit pozycji) | must |
| REQ-015 | Frontend — ekran kontrahentów | must |

---

## Kluczowe reguły biznesowe

1. Wyciąg powstaje zawsze ze statusem **W** (wprowadzony).
2. Zmiana statusu możliwa wyłącznie z **W**: W→Z (zatwierdzenie) lub W→X (anulowanie).
3. Zmiana statusu wyciągu przenoszona kaskadowo na wszystkie jego pozycje.
4. Wyciąg o statusie **Z** lub **X** jest tylko do odczytu — brak możliwości edycji nagłówka, dodawania, edytowania i usuwania pozycji.
5. Pozycja wyciągu nie zmienia statusu samodzielnie — wyłącznie razem z wyciągiem.
6. Rodzaj pozycji: **W** (wpłata) / **Y** (wypłata).
7. Edycja pozycji w statusie W odbywa się jako inline edit bezpośrednio w wierszu tabeli.

---

## User stories

### US-01: Tworzenie wyciągu bankowego
**Jako** pracownik działu finansowego
**chcę** zarejestrować nowy wyciąg bankowy klikając przycisk na ekranie listy
**aby** rozpocząć ewidencję operacji bankowych dla danego rachunku i okresu.

| # | GIVEN | WHEN | THEN |
|---|---|---|---|
| 1 | Jestem na ekranie listy wyciągów | klikam przycisk „Dodaj wyciąg" | Przechodzę do formularza tworzenia wyciągu |
| 2 | Formularz z poprawnymi danymi | zatwierdzam formularz | Wyciąg zapisany ze statusem W; przekierowanie do ekranu szczegółów |
| 3 | Formularz z brakującym wymaganym polem | zatwierdzam formularz | Pole oznaczone błędem walidacyjnym; żądanie do API nie jest wysyłane |
| 4 | Lista jest pusta (brak wyciągów) | patrzę na ekran listy | Przycisk „Dodaj wyciąg" jest widoczny i aktywny |

---

### US-02: Przeglądanie i wyszukiwanie wyciągów
**Jako** pracownik działu finansowego
**chcę** przeglądać listę wyciągów i filtrować ją po dacie, koncie IBAN i numerze wyciągu
**aby** szybko odnaleźć interesujący mnie wyciąg.

| # | GIVEN | WHEN | THEN |
|---|---|---|---|
| 1 | Istnieją wyciągi w systemie | otwieram ekran listy | Tabela z kolumnami: numer wyciągu, data, IBAN, waluta, status |
| 2 | Ekran listy | podaję filtr po dacie i zatwierdzam | Tabela pokazuje wyłącznie wyciągi z pasującą datą |
| 3 | Ekran listy | podaję filtr po numerze konta IBAN | Tabela pokazuje wyciągi dla danego rachunku |
| 4 | Ekran listy | podaję filtr po numerze wyciągu | Tabela pokazuje wyłącznie pasujący wyciąg |
| 5 | Filtry nie pasują do żadnego wyciągu | zatwierdzam wyszukiwanie | Wyświetlany jest komunikat „Brak wyników" |
| 6 | Ekran listy | klikam wiersz wyciągu | Przechodzę do ekranu szczegółów wyciągu |

---

### US-03: Edycja wyciągu w statusie W
**Jako** pracownik działu finansowego
**chcę** móc poprawić dane nagłówkowe wyciągu dopóki nie jest zatwierdzony
**aby** skorygować ewentualne błędy przed zatwierdzeniem.

| # | GIVEN | WHEN | THEN |
|---|---|---|---|
| 1 | Wyciąg o statusie W, ekran szczegółów | klikam „Edytuj" | Otwieram formularz edycji nagłówka wyciągu |
| 2 | Formularz edycji z poprawnymi zmianami | zatwierdzam | Dane zaktualizowane; powrót do ekranu szczegółów |
| 3 | Wyciąg o statusie Z lub X | patrzę na ekran szczegółów | Przycisk „Edytuj" jest niewidoczny lub zablokowany |

---

### US-04: Zarządzanie pozycjami wyciągu
**Jako** pracownik działu finansowego
**chcę** dodawać, edytować inline i usuwać pozycje wyciągu w statusie W
**aby** odzwierciedlić rzeczywiste operacje bankowe.

| # | GIVEN | WHEN | THEN |
|---|---|---|---|
| 1 | Wyciąg o statusie W | dodaję pozycję z poprawnymi danymi | Pozycja pojawia się w tabeli; sumy wpłat/wypłat przeliczone |
| 2 | Wyciąg o statusie W, istniejąca pozycja | klikam ikonę edycji wiersza | Wiersz przechodzi w tryb inline edit (pola stają się edytowalne) |
| 3 | Wiersz w trybie inline edit | zatwierdzam zmiany | Dane zapisane; wiersz wraca do trybu odczytu; sumy przeliczone |
| 4 | Wyciąg o statusie W, istniejąca pozycja | usuwam pozycję z potwierdzeniem | Pozycja znika z listy; sumy przeliczone |
| 5 | Wyciąg o statusie Z lub X | patrzę na ekran szczegółów | Akcje „Dodaj pozycję", ikony edycji i usunięcia pozycji są niewidoczne lub zablokowane |

---

### US-05: Zmiana statusu wyciągu
**Jako** pracownik działu finansowego
**chcę** zatwierdzić lub anulować wyciąg bankowy
**aby** zakończyć jego przetwarzanie i uniemożliwić przypadkowe zmiany.

| # | GIVEN | WHEN | THEN |
|---|---|---|---|
| 1 | Wyciąg o statusie W | klikam „Zatwierdź" | Wyświetla się dialog potwierdzenia |
| 2 | Dialog potwierdzenia zatwierdzenia | potwierdzam | Status wyciągu i wszystkich pozycji zmienia się na Z; ekran w trybie tylko do odczytu |
| 3 | Wyciąg o statusie W | klikam „Anuluj wyciąg" | Wyświetla się dialog potwierdzenia |
| 4 | Dialog potwierdzenia anulowania | potwierdzam | Status wyciągu i wszystkich pozycji zmienia się na X; ekran w trybie tylko do odczytu |
| 5 | Wyciąg o statusie Z lub X | patrzę na ekran szczegółów | Przyciski „Zatwierdź" i „Anuluj wyciąg" są niewidoczne lub zablokowane |

---

### US-06: Zarządzanie kontrahentami
**Jako** pracownik działu finansowego
**chcę** przeglądać listę kontrahentów i dodawać nowych
**aby** przypisywać ich do pozycji wyciągu.

| # | GIVEN | WHEN | THEN |
|---|---|---|---|
| 1 | Istnieją kontrahenci | otwieram ekran kontrahentów | Lista wyświetla wszystkich kontrahentów z nazwami |
| 2 | Formularz dodania kontrahenta | podaję poprawną nazwę i zatwierdzam | Kontrahent pojawia się na liście |
| 3 | Formularz dodania kontrahenta | zostawiam nazwę pustą | Formularz pokazuje błąd walidacyjny; żądanie nie jest wysyłane |

---

### US-07: Nawigacja między modułami
**Jako** użytkownik aplikacji
**chcę** mieć zawsze widoczne menu nawigacyjne po lewej stronie
**aby** sprawnie przełączać się między modułami.

| # | GIVEN | WHEN | THEN |
|---|---|---|---|
| 1 | Dowolny ekran aplikacji | patrzę na widok | Po lewej stronie widoczny panel z pozycjami „Wyciągi bankowe" i „Kontrahenci" |
| 2 | Panel nawigacyjny | klikam „Wyciągi bankowe" | Przechodzę do listy wyciągów |
| 3 | Panel nawigacyjny | klikam „Kontrahenci" | Przechodzę do ekranu kontrahentów |
| 4 | Aktualny ekran to lista wyciągów | patrzę na menu | Pozycja „Wyciągi bankowe" jest aktywna (wyróżniona kolorystycznie) |

---

## Definition of Done

### Sprint 01a — DoD

- [ ] Migracje Flyway tworzą tabele `bank_statements`, `statement_items`, `contractors` z wymaganymi ograniczeniami
- [ ] Wszystkie endpointy API (REQ-008, REQ-009, REQ-010) zwracają poprawne kody HTTP i body
- [ ] Reguły biznesowe zmiany statusu (blokada edycji Z/X, kaskada na pozycje) pokryte testami jednostkowymi
- [ ] Każdy endpoint ma co najmniej jeden test integracyjny (Testcontainers) pokrywający ścieżkę szczęśliwą i główne przypadki błędu
- [ ] `./gradlew test` przechodzi bez błędów
- [ ] Kod przeszedł code-review (agent `code-reviewer`)
- [ ] REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-016 mają status `verified`

### Sprint 01b — DoD

- [ ] Frontend kompiluje się bez błędów (`ng build`)
- [ ] Nawigacja boczna działa na wszystkich ekranach, aktywna pozycja jest wyróżniona
- [ ] Ekran listy wyciągów: filtrowanie działa, przycisk „Dodaj wyciąg" widoczny zawsze
- [ ] Formularz tworzenia/edycji: walidacja działa, po zapisie przekierowanie do szczegółów
- [ ] Ekran szczegółów: inline edit pozycji działa, sumy dynamicznie przeliczane, blokada dla Z/X
- [ ] Dialogi potwierdzenia przed zatwierdzeniem i anulowaniem wyciągu
- [ ] Ekran kontrahentów: lista + formularz dodania z walidacją
- [ ] Wygląd Angular Material, miękka kolorystyka (zieleń lub błękit), spójny w całej aplikacji
- [ ] Każdy komponent Angular ma testy jednostkowe (`ng test` przechodzi)
- [ ] Kod przeszedł code-review (agent `code-reviewer`)
- [ ] REQ-011, REQ-012, REQ-013, REQ-014, REQ-015 mają status `verified`
- [ ] `context-keeper` aktualizuje CLAUDE.md i słownik domenowy po 01b

---

## Sugerowana kolejność realizacji

### Sprint 01a
1. Migracje Flyway: `contractors`, `bank_statements`, `statement_items` (REQ-006, REQ-007)
2. CRUD kontrahentów — prosty endpoint bez reguł statusu (REQ-010)
3. CRUD wyciągów + reguły statusu + kaskada na pozycje (REQ-008)
4. CRUD pozycji wyciągu z walidacją statusu nadrzędnego wyciągu (REQ-009)
5. Testy jednostkowe reguł domenowych + testy integracyjne (REQ-016)

### Sprint 01b
1. Szkielet layoutu z Angular Material sidenav (REQ-011) — przed budową ekranów
2. Ekran kontrahentów (REQ-015) — prosty, dobry do weryfikacji połączenia z API
3. Lista wyciągów z filtrowaniem (REQ-012)
4. Formularz tworzenia/edycji wyciągu (REQ-013)
5. Ekran szczegółów z inline edit i zmianami statusu (REQ-014) — najbardziej złożony

---

## Techdebt z poprzednich sprintów — do zamknięcia przy okazji Sprint 01

Poniższe pozycje z CLAUDE.md mogą być naprawione przez backend-dev / frontend-dev przy okazji:

- `securityContext` dla podów backend i postgres w k8s (runAsNonRoot, readOnlyRootFilesystem)
- `securityContext` dla poda pgAdmin
- `protected` dla pól signals w `VersionComponent`
- Security headers w nginx.conf (X-Frame-Options, CSP)
- `subPath: pgdata` dla volumeMount PostgreSQL PVC
- `toSignal()` zamiast ręcznego `.subscribe()` w Angular
- Brak integracyjnego testu ścieżki błędu 500 dla `GET /api/v1/version`

---

## Uwagi analityka

Podział na 01a/01b zaakceptowany przez właściciela. Zakres funkcjonalny nie jest redukowany.

Edycja pozycji wyciągu (REQ-014, US-04) realizowana jako **inline edit** — pola w wierszu tabeli stają się edytowalne po kliknięciu ikony edycji. Decyzja zatwierdzona przez właściciela.

---

## Retro

**Data zamknięcia:** 2026-04-26

### Co poszło dobrze
- Pełny backend domenowy (hexagonal, Testcontainers) dostarczony w 01a bez regresji
- Frontend Angular 19 ze standalone components i signals — 72 testy jednostkowe, wszystkie zielone po naprawie jednego błędu w teście `ContractorListComponent`
- REQ-017 (automatyczne salda) zaimplementowane i pokryte 10 testami integracyjnymi (TC-SOB01..10)

### Co można poprawić
- Tester agent wyczerpał limit tokenów w trakcie weryfikacji DoD — warto podzielić weryfikację na mniejsze kroki w kolejnych sprintach
- Test `ContractorListComponent` miał błąd: `returnValues(mockPage, extended)` zamiast `returnValue(extended)` — initial load w `beforeEach` zużył już pierwszy element; warto dodać tę pułapkę do konwencji testów frontendowych

### Blokery / Techdebt przeniesiony do Sprint 02
- Brak `canActivate` guard na `/statements/:id/edit` (SHOULD)
- Brak testu `itemColumns()` dla statusów Z/X w `statement-detail.component` (NICE)
- Bundle Angular 566 kB > 500 kB — rozważyć lazy loading (NICE)
- Brak integracyjnego testu błędu 500 dla `GET /api/v1/version` (Techdebt)
