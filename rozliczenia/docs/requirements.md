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

---

## Sprint 01 — Rejestracja wyciągów bankowych

### REQ-006: Model danych — wyciąg bankowy
- **Priorytet:** must
- **Opis:** W bazie danych istnieje tabela `bank_statements` przechowująca nagłówek wyciągu bankowego: datę wyciągu, numer wyciągu, walutę (kod ISO 4217), numer konta IBAN, saldo początkowe, saldo końcowe, uwagi, status (W/Z/X) oraz kolumny audytowe (`created_at`, `updated_at`, `created_by`, `updated_by`). Tabela tworzona migracją Flyway.
- **User story:** Jako system chcę przechowywać dane nagłówkowe wyciągu bankowego, aby umożliwić rejestrację i przeglądanie wyciągów.
- **Kryteria akceptacji:**
  - GIVEN świeża baza WHEN backend startuje THEN Flyway wykonuje migrację tworzącą tabelę `bank_statements` z wymaganymi kolumnami
  - GIVEN tabela istnieje WHEN sprawdzam schemat THEN kolumna `status` przyjmuje wyłącznie wartości `W`, `Z`, `X`
  - GIVEN tabela istnieje WHEN sprawdzam schemat THEN kolumna `currency` ma długość 3 znaków (kod ISO 4217)
  - GIVEN tabela istnieje WHEN sprawdzam schemat THEN kolumna `iban` jest typu tekstowego i istnieje ograniczenie unikalności na parze (`iban`, `statement_number`)
- **Sprint:** 01a
- **Status:** verified

### REQ-007: Model danych — pozycja wyciągu i kontrahent
- **Priorytet:** must
- **Opis:** W bazie danych istnieje tabela `statement_items` (pozycje wyciągu) powiązana FK z `bank_statements` oraz tabela `contractors` (kontrahenci, na razie tylko nazwa). Pozycja zawiera: status (W/Z/X), rodzaj (W — wpłata, Y — wypłata), numer pozycji na wyciągu, FK do kontrahenta, kwotę, tytuł, datę transakcji, datę księgowania, datę wprowadzenia oraz kolumny audytowe.
- **User story:** Jako system chcę przechowywać pozycje wyciągu powiązane z kontrahentem, aby umożliwić szczegółową ewidencję operacji bankowych.
- **Kryteria akceptacji:**
  - GIVEN świeża baza WHEN backend startuje THEN Flyway tworzy tabele `statement_items` i `contractors`
  - GIVEN tabela `statement_items` istnieje WHEN sprawdzam schemat THEN kolumna `type` przyjmuje wyłącznie wartości `W` i `Y`
  - GIVEN tabela `statement_items` istnieje WHEN sprawdzam schemat THEN kolumna `status` przyjmuje wyłącznie wartości `W`, `Z`, `X`
  - GIVEN tabela `statement_items` istnieje WHEN sprawdzam schemat THEN kolumna `statement_id` jest FK do `bank_statements.id`
- **Sprint:** 01a
- **Status:** verified

### REQ-008: API — zarządzanie wyciągami (CRUD + zmiany statusu)
- **Priorytet:** must
- **Opis:** Backend wystawia REST API umożliwiające: tworzenie wyciągu (status W), pobranie listy wyciągów z filtrowaniem po dacie wyciągu / numerze konta / numerze wyciągu (stronicowanie), pobranie szczegółów wyciągu (nagłówek + pozycje), aktualizację nagłówka wyciągu o statusie W, zmianę statusu W→X (anulowanie) oraz W→Z (zatwierdzenie). Anulowanie zmienia status wyciągu i wszystkich jego pozycji na X; zatwierdzenie zmienia status wyciągu i wszystkich pozycji na Z. Wyciąg o statusie Z lub X nie może być edytowany ani zmieniać statusu.
- **User story:** Jako użytkownik chcę przez API rejestrować, edytować i zarządzać cyklem życia wyciągów bankowych, aby prowadzić kompletną ewidencję.
- **Kryteria akceptacji:**
  - GIVEN poprawne dane WHEN `POST /api/v1/bank-statements` THEN wyciąg jest zapisany ze statusem W i zwracany z kodem 201
  - GIVEN istniejące wyciągi WHEN `GET /api/v1/bank-statements` z parametrami filtrowania THEN zwracana jest stronicowana lista pasujących wyciągów
  - GIVEN istniejący wyciąg WHEN `GET /api/v1/bank-statements/{id}` THEN zwracany jest nagłówek i lista pozycji
  - GIVEN wyciąg o statusie W WHEN `PUT /api/v1/bank-statements/{id}` z poprawnymi danymi THEN nagłówek wyciągu jest zaktualizowany
  - GIVEN wyciąg o statusie Z lub X WHEN `PUT /api/v1/bank-statements/{id}` THEN zwracany jest błąd 422
  - GIVEN wyciąg o statusie W WHEN `POST /api/v1/bank-statements/{id}/cancel` THEN status wyciągu i wszystkich pozycji zmienia się na X
  - GIVEN wyciąg o statusie W WHEN `POST /api/v1/bank-statements/{id}/approve` THEN status wyciągu i wszystkich pozycji zmienia się na Z
  - GIVEN wyciąg o statusie Z lub X WHEN `POST /api/v1/bank-statements/{id}/cancel` lub `/approve` THEN zwracany jest błąd 422 z czytelnym komunikatem
  - GIVEN niepoprawne dane WHEN tworzę lub aktualizuję wyciąg THEN zwracany jest błąd 400 z opisem naruszonych walidacji
- **Sprint:** 01a
- **Status:** verified

### REQ-009: API — zarządzanie pozycjami wyciągu
- **Priorytet:** must
- **Opis:** Backend wystawia REST API do dodawania pozycji do wyciągu o statusie W, pobierania listy pozycji, aktualizacji istniejącej pozycji (tylko gdy wyciąg ma status W) oraz usuwania pozycji (tylko gdy wyciąg ma status W).
- **User story:** Jako użytkownik chcę przez API dodawać, edytować i usuwać pozycje wyciągu w statusie W, aby zbudować kompletny i poprawny rejestr operacji.
- **Kryteria akceptacji:**
  - GIVEN wyciąg o statusie W WHEN `POST /api/v1/bank-statements/{id}/items` z poprawnymi danymi THEN pozycja jest zapisana ze statusem W i zwracana z kodem 201
  - GIVEN wyciąg o statusie W WHEN `PUT /api/v1/bank-statements/{id}/items/{itemId}` z poprawnymi danymi THEN pozycja jest zaktualizowana
  - GIVEN wyciąg o statusie Z lub X WHEN `POST` lub `PUT` na pozycji THEN zwracany jest błąd 422
  - GIVEN pozycje wyciągu WHEN `GET /api/v1/bank-statements/{id}/items` THEN zwracana jest lista pozycji
  - GIVEN wyciąg o statusie W WHEN `DELETE /api/v1/bank-statements/{id}/items/{itemId}` THEN pozycja jest usunięta
  - GIVEN wyciąg o statusie Z lub X WHEN `DELETE` na pozycji THEN zwracany jest błąd 422
- **Sprint:** 01a
- **Status:** verified

### REQ-010: API — zarządzanie kontrahentami
- **Priorytet:** must
- **Opis:** Backend wystawia REST API umożliwiające pobranie listy kontrahentów oraz dodanie nowego kontrahenta (na razie tylko nazwa).
- **User story:** Jako użytkownik chcę przez API zarządzać listą kontrahentów, aby przypisywać ich do pozycji wyciągu.
- **Kryteria akceptacji:**
  - GIVEN istniejący kontrahenci WHEN `GET /api/v1/contractors` THEN zwracana jest lista wszystkich kontrahentów
  - GIVEN poprawna nazwa WHEN `POST /api/v1/contractors` THEN kontrahent jest zapisany i zwracany z kodem 201
  - GIVEN pusta lub null nazwa WHEN `POST /api/v1/contractors` THEN zwracany jest błąd 400
- **Sprint:** 01a
- **Status:** verified

### REQ-011: Frontend — nawigacja boczna
- **Priorytet:** must
- **Opis:** Aplikacja posiada stały panel nawigacyjny po lewej stronie (Angular Material sidenav lub nav list) z pozycjami: „Wyciągi bankowe" i „Kontrahenci". Aktywna pozycja jest wizualnie wyróżniona. Styl spójny z miękką kolorystyką aplikacji (zieleń lub błękit).
- **User story:** Jako użytkownik chcę mieć stale widoczne menu nawigacyjne po lewej stronie, aby sprawnie poruszać się między sekcjami aplikacji.
- **Kryteria akceptacji:**
  - GIVEN dowolny ekran aplikacji WHEN patrzę na widok THEN po lewej stronie widoczny jest panel z pozycjami „Wyciągi bankowe" i „Kontrahenci"
  - GIVEN panel nawigacyjny WHEN klikam „Wyciągi bankowe" THEN przechodzę do listy wyciągów
  - GIVEN panel nawigacyjny WHEN klikam „Kontrahenci" THEN przechodzę do ekranu kontrahentów
  - GIVEN aktualny ekran to lista wyciągów WHEN patrzę na menu THEN pozycja „Wyciągi bankowe" jest aktywna (wyróżniona)
- **Sprint:** 01b
- **Status:** verified

### REQ-012: Frontend — lista wyciągów z wyszukiwaniem
- **Priorytet:** must
- **Opis:** Ekran listy wyciągów bankowych z filtrowaniem po dacie wyciągu, numerze konta IBAN i numerze wyciągu. Wyniki prezentowane w tabeli Angular Material. Ekran zawiera przycisk „Dodaj wyciąg" dostępny zawsze (niezależnie od tego czy lista jest pusta). Miękka kolorystyka (zieleń lub błękit).
- **User story:** Jako użytkownik chcę przeglądać listę wyciągów, filtrować ją po kluczowych polach i móc dodać nowy wyciąg bezpośrednio z tego ekranu, aby sprawnie zarządzać rejestrem wyciągów.
- **Kryteria akceptacji:**
  - GIVEN istnieją wyciągi WHEN otwiera się ekran listy THEN wyciągi prezentowane są w tabeli z kolumnami: numer wyciągu, data, konto IBAN, waluta, status
  - GIVEN ekran listy WHEN wypełniam dowolną kombinację filtrów i zatwierdzam THEN tabela odświeża się i pokazuje tylko pasujące wyciągi
  - GIVEN ekran listy WHEN klikam wiersz wyciągu THEN przechodzę do ekranu szczegółów
  - GIVEN ekran listy — niezależnie od tego czy lista jest pusta WHEN klikam „Dodaj wyciąg" THEN przechodzę do formularza tworzenia nowego wyciągu
  - GIVEN brak wyciągów pasujących do filtrów WHEN wyszukuję THEN wyświetlany jest komunikat „Brak wyników"
- **Sprint:** 01b
- **Status:** verified

### REQ-013: Frontend — formularz tworzenia i edycji wyciągu
- **Priorytet:** must
- **Opis:** Formularz umożliwiający wprowadzenie wszystkich pól nagłówka wyciągu. Formularz służy zarówno do tworzenia nowego wyciągu (nawigacja z listy), jak i edycji istniejącego wyciągu o statusie W (nawigacja ze szczegółów). Dla statusów Z i X formularz jest niedostępny.
- **User story:** Jako użytkownik chcę móc wprowadzić i edytować dane nagłówkowe wyciągu w statusie W, aby korygować błędy przed zatwierdzeniem.
- **Kryteria akceptacji:**
  - GIVEN formularz tworzenia WHEN podaję poprawne dane i zatwierdzam THEN wyciąg jest tworzony ze statusem W i system przekierowuje do ekranu szczegółów nowego wyciągu
  - GIVEN formularz edycji wyciągu o statusie W WHEN zmieniam dane i zatwierdzam THEN dane są zaktualizowane i system wraca do szczegółów wyciągu
  - GIVEN formularz WHEN brakuje wymaganego pola THEN pole jest oznaczone błędem walidacyjnym i formularz nie jest wysyłany
  - GIVEN wyciąg o statusie Z lub X WHEN próbuję otworzyć formularz edycji THEN system nie wyświetla formularza (akcja edycji jest niewidoczna lub zablokowana)
- **Sprint:** 01b
- **Status:** verified

### REQ-014: Frontend — szczegóły wyciągu
- **Priorytet:** must
- **Opis:** Ekran szczegółów wyciągu prezentuje nagłówek (wszystkie pola + łączna liczba i kwota wpłat, łączna liczba i kwota wypłat) oraz tabelę pozycji z możliwością dodawania, edytowania (inline edit bezpośrednio w wierszu tabeli) i usuwania pozycji — wyłącznie dla wyciągu o statusie W. Dla statusów Z i X ekran jest tylko do odczytu. Dostępne przyciski zmiany statusu: W→Z („Zatwierdź") i W→X („Anuluj wyciąg"), wyłącznie dla statusu W, z potwierdzeniem przed akcją.
- **User story:** Jako użytkownik chcę zobaczyć pełne szczegóły wyciągu z sumami i pozycjami oraz móc zarządzać jego pozycjami bezpośrednio w tabeli i zmieniać cykl życia wyciągu w jednym miejscu.
- **Kryteria akceptacji:**
  - GIVEN wyciąg o dowolnym statusie WHEN otwiera się ekran szczegółów THEN widoczny jest nagłówek z sumami wpłat i wypłat oraz tabela pozycji
  - GIVEN wyciąg o statusie W WHEN klikam „Zatwierdź" THEN system wyświetla dialog potwierdzenia; po potwierdzeniu status zmienia się na Z i ekran przechodzi w tryb tylko do odczytu
  - GIVEN wyciąg o statusie W WHEN klikam „Anuluj wyciąg" THEN system wyświetla dialog potwierdzenia; po potwierdzeniu status zmienia się na X i ekran przechodzi w tryb tylko do odczytu
  - GIVEN wyciąg o statusie Z lub X WHEN patrzę na ekran THEN przyciski „Zatwierdź", „Anuluj wyciąg", „Dodaj pozycję", ikony edycji i usunięcia pozycji są niewidoczne lub zablokowane
  - GIVEN wyciąg o statusie W WHEN dodaję pozycję z poprawnymi danymi THEN pozycja pojawia się na liście, a sumy wpłat/wypłat w nagłówku aktualizują się
  - GIVEN wyciąg o statusie W, wiersz w tabeli pozycji WHEN klikam ikonę edycji wiersza THEN wiersz przechodzi w tryb inline edit (pola stają się edytowalne bezpośrednio w tabeli)
  - GIVEN wiersz w trybie inline edit WHEN zatwierdzam zmiany THEN dane są zapisane, wiersz wraca do trybu odczytu, sumy są przeliczone
  - GIVEN wyciąg o statusie W WHEN usuwam pozycję z potwierdzeniem THEN pozycja znika z listy, a sumy są przeliczone
- **Sprint:** 01b
- **Status:** verified

### REQ-015: Frontend — ekran kontrahentów
- **Priorytet:** must
- **Opis:** Ekran z listą kontrahentów i formularzem (lub dialogiem) dodania nowego kontrahenta — pole: nazwa. Angular Material, styl spójny z resztą aplikacji.
- **User story:** Jako użytkownik chcę zobaczyć listę kontrahentów i dodać nowego, aby móc przypisywać ich do pozycji wyciągu.
- **Kryteria akceptacji:**
  - GIVEN istnieją kontrahenci WHEN otwieram ekran THEN lista wyświetla wszystkich kontrahentów z nazwami
  - GIVEN formularz dodania kontrahenta WHEN podaję poprawną nazwę i zatwierdzam THEN kontrahent pojawia się na liście
  - GIVEN formularz dodania kontrahenta WHEN zostawiam nazwę pustą i zatwierdzam THEN formularz pokazuje komunikat walidacyjny i nie wysyła żądania
- **Sprint:** 01b
- **Status:** verified

### REQ-017: Automatyczne saldo otwarcia i zamknięcia wyciągu
- **Priorytet:** must
- **Opis:** Przy tworzeniu nowego wyciągu formularz zawsze wstępnie wypełnia pole `balanceOpening` — system pobiera `balanceClosing` ostatniego wyciągu dla tego samego IBAN (posortowanego malejąco po `statementDate`); jeśli nie istnieje żaden poprzedni wyciąg, proponowane jest 0. Użytkownik widzi sugerowaną wartość i może ją zmienić przed zapisem. Backend dostarcza sugerowane saldo przez dedykowane zapytanie przed otwarciem formularza (`GET /api/v1/bank-statements/suggested-opening-balance?iban=...`). Pole `balanceOpening` na API pozostaje wymagane — to frontend odpowiada za wstępne wypełnienie. Saldo zamknięcia (`balanceClosing`) nie jest podawane przez użytkownika ani przy tworzeniu ani przy edycji — jest wyliczane przez backend jako `balanceOpening + Σ wpłat (W) − Σ wypłat (Y)` i aktualizowane przy każdej zmianie pozycji (dodanie, edycja, usunięcie).
- **User story:** Jako użytkownik chcę, żeby saldo otwarcia było automatycznie zaproponowane na podstawie poprzedniego wyciągu (ale mogę je zmienić), a saldo zamknięcia wyliczało się samo po dodaniu pozycji, aby nie musieć ręcznie przeliczać sald.
- **Kryteria akceptacji:**
  - GIVEN brak poprzedniego wyciągu dla IBAN WHEN otwieram formularz tworzenia wyciągu THEN pole `balanceOpening` jest wstępnie wypełnione wartością 0
  - GIVEN istnieje wyciąg dla tego samego IBAN WHEN otwieram formularz tworzenia wyciągu THEN pole `balanceOpening` jest wstępnie wypełnione `balanceClosing` najnowszego wyciągu dla tego IBAN
  - GIVEN wstępnie wypełnione `balanceOpening` WHEN zmieniam wartość i zatwierdzam THEN zapisana jest wartość wpisana przez użytkownika
  - GIVEN `GET /api/v1/bank-statements/suggested-opening-balance?iban=PL...` WHEN istnieje poprzedni wyciąg THEN zwraca `{"suggestedOpeningBalance": <balanceClosing poprzedniego>}`
  - GIVEN `GET /api/v1/bank-statements/suggested-opening-balance?iban=PL...` WHEN brak poprzedniego wyciągu THEN zwraca `{"suggestedOpeningBalance": 0}`
  - GIVEN wyciąg z `balanceOpening = 100` i brak pozycji WHEN sprawdzam wyciąg THEN `balanceClosing = 100`
  - GIVEN wyciąg z `balanceOpening = 100` i pozycjami: wpłata 50, wypłata 30 WHEN sprawdzam wyciąg THEN `balanceClosing = 120`
  - GIVEN wyciąg o statusie W WHEN dodaję/edytuję/usuwam pozycję THEN `balanceClosing` wyciągu jest przeliczone
  - GIVEN request `POST /api/v1/bank-statements` THEN pole `balanceClosing` nie jest wymagane (usunięte z API)
  - GIVEN request `PUT /api/v1/bank-statements/{id}` THEN pole `balanceClosing` nie jest wymagane (usunięte z API)
- **Sprint:** 01b
- **Status:** verified

### REQ-016: Testy — backend wyciągów i kontrahentów
- **Priorytet:** must
- **Opis:** Testy jednostkowe logiki domenowej (reguły zmiany statusu, reguły edycji) oraz testy integracyjne (Testcontainers) dla wszystkich endpointów wyciągów i kontrahentów.
- **User story:** Jako zespół chcę mieć automatyczne testy backendu pokrywające reguły biznesowe, aby mieć pewność że nie zostaną przypadkowo złamane.
- **Kryteria akceptacji:**
  - GIVEN testy jednostkowe reguł statusu WHEN uruchamiam `./gradlew test` THEN wszystkie testy przechodzą
  - GIVEN test integracyjny WHEN próbuję zatwierdzić wyciąg o statusie X THEN endpoint zwraca 422
  - GIVEN test integracyjny WHEN próbuję edytować wyciąg o statusie Z THEN endpoint zwraca 422
  - GIVEN test integracyjny WHEN tworzę wyciąg z brakującymi polami obowiązkowymi THEN endpoint zwraca 400
  - GIVEN test integracyjny WHEN anuluję wyciąg o statusie W THEN wszystkie pozycje wyciągu mają status X
  - GIVEN test integracyjny WHEN zatwierdzam wyciąg o statusie W THEN wszystkie pozycje wyciągu mają status Z
- **Sprint:** 01a
- **Status:** verified
