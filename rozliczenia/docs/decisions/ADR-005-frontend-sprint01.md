# ADR-005 — Architektura frontendu Sprint 01 (Angular Material, layout, routing)

- **Data:** 2026-04-20
- **Status:** accepted
- **Autor:** architect

## Kontekst

Sprint 01b wprowadza trzy nowe ekrany (lista wyciągów, szczegóły wyciągu, kontrahenci) oraz globalny layout aplikacji z nawigacją boczną. Musimy zdecydować o:
- dodaniu Angular Material jako biblioteki UI,
- motywie kolorystycznym,
- strukturze layoutu (sidenav + toolbar),
- organizacji routingu (standalone routing),
- organizacji folderów feature,
- sposobie filtrowania listy wyciągów.

Obecny frontend (Sprint 0) to minimalna aplikacja bez routingu, bez Angular Material, z jednym komponentem `VersionComponent`.

## Decyzja

### 1. Angular Material jako biblioteka UI — dodana do `package.json`

Angular Material (pakiet `@angular/material`) dodany jako zależność produkcyjna. Wersja zgodna z zainstalowaną wersją Angular (ten sam major).

Uzasadnienie: właściciel zdecydował. Angular Material jest oficjalną biblioteką komponentów dla Angulara — spójna API, dobra dostępność (a11y), zintegrowana z CDK. Eliminuje konieczność budowania od zera komponentów stołu, formularzy, dialogów.

### 2. Motyw kolorystyczny: primary = Teal (zielono-niebieski), accent = Amber

- **Primary:** `teal` (Material Design 2 palette — `$mat-teal`) — wartość `#009688`
- **Accent:** `amber` — wartość `#FFB300`
- **Warn:** domyślny `red`

Uzasadnienie: aplikacja finansowa — ciepłe, spokojne barwy. Teal jest neutralny (ani czysta zieleń, ani czysty błękit), profesjonalny, dobrze czytelny. Właściciel wskazał "zieleń lub błękit" — teal spełnia oba. Amber jako accent daje kontrast przy przyciskach akcji bez agresywnych barw. Jasny motyw (light theme) jako domyślny.

### 3. Layout: `mat-sidenav-container` + stały `mat-sidenav` + `mat-toolbar`

```
AppComponent
└── mat-sidenav-container
    ├── mat-sidenav (mode="side", opened, fixedInViewport)  ← nawigacja
    │   └── mat-nav-list z routerLink
    └── mat-sidenav-content
        ├── mat-toolbar (nagłówek aplikacji z tytułem)
        └── <router-outlet>
```

Sidenav zawsze widoczny (`mode="side"`, `opened`), bez możliwości zamknięcia w Sprint 01 (brak hamburgera — YAGNI). Szerokość bocznego panelu: 240px.

`AppComponent` przebudowany w Sprint 01b — staje się shell-em layoutu zamiast prostego wrappera.

### 4. Routing: standalone components routing, lazy-loaded feature routes

`app.config.ts` używa `provideRouter()` z `withComponentInputBinding()`. Routing główny w `app.routes.ts`:

```typescript
// app.routes.ts (zarys)
export const routes: Routes = [
  { path: '', redirectTo: 'statements', pathMatch: 'full' },
  {
    path: 'statements',
    loadChildren: () => import('./features/statements/statements.routes').then(m => m.STATEMENTS_ROUTES)
  },
  {
    path: 'contractors',
    loadChildren: () => import('./features/contractors/contractors.routes').then(m => m.CONTRACTORS_ROUTES)
  }
];
```

Wewnątrz każdego feature — własny plik `*.routes.ts` z routable standalone components.

Uzasadnienie: lazy-loading redukuje initial bundle. Standalone routing bez NgModules — zgodnie z ADR-001 i kierunkiem Angulara. `withComponentInputBinding()` umożliwia przekazywanie parametrów trasy jako `@Input()` — mniej boilerplate niż `ActivatedRoute.params`.

### 5. Struktura folderów feature: `statements/` i `contractors/`

```
src/app
├── core/
│   ├── layout/             # AppShellComponent (sidenav + toolbar)
│   └── interceptors/       # opcjonalne w Sprint 01
├── shared/
│   └── components/         # reusable: confirm-dialog, loading-spinner itp.
└── features/
    ├── version/            # istniejący Sprint 0
    ├── statements/
    │   ├── statements.routes.ts
    │   ├── list/           # StatementListComponent
    │   ├── detail/         # StatementDetailComponent
    │   ├── form/           # StatementFormComponent
    │   └── services/       # StatementService (HTTP)
    └── contractors/
        ├── contractors.routes.ts
        ├── list/           # ContractorListComponent
        └── services/       # ContractorService (HTTP)
```

`AppComponent` importuje `AppShellComponent` z `core/layout/` zamiast bezpośrednio renderować sidenav — separacja shell od routing-root.

### 6. Filtrowanie listy wyciągów: server-side przez query params

Filtry (data wyciągu, IBAN, numer wyciągu) wysyłane jako query params do API:
```
GET /api/v1/bank-statements?iban=...&statementNumber=...&dateFrom=...&dateTo=...
```

Komponent `StatementListComponent` używa `signal` do przechowywania wartości filtrów i wywołuje serwis HTTP przy każdej zmianie filtrów (debounce 300ms dla pól tekstowych).

Uzasadnienie: server-side filtrowanie jest spójne z paginacją (decyzja z ADR-003). Client-side filter działałby tylko na załadowanej stronie — nie na całym zbiorze danych. Spójność UX: "filtruję i widzę wyniki z całej bazy", nie tylko z bieżącej strony.

### 7. Brak NgRx w Sprint 01

Stan lokalny przez signals w komponentach. Brak globalnego store. Dane ładowane przez serwisy HTTP przy nawigacji do ekranu.

Uzasadnienie: nie ma jeszcze cross-feature state sharing. Każdy ekran ma swój własny cykl życia danych. NgRx zostanie rozważony gdy pojawi się realna potrzeba (patrz ADR-001, punkt 3).

## Konsekwencje

### Pozytywne
- Angular Material eliminuje konieczność ręcznego stylowania tabel, formularzy, dialogów.
- Teal + Amber to profesjonalna, czytelna paleta spójna z aplikacją finansową.
- Lazy-loaded feature routing = mniejszy initial bundle, łatwe rozszerzanie o nowe feature.
- Server-side filtrowanie skaluje się poprawnie z paginacją.
- Czytelna struktura folderów — każdy developer (agent) wie gdzie szukać i gdzie dodawać kod.

### Negatywne / kompromisy
- `AppComponent` wymaga refaktoringu w Sprint 01b (dodanie layoutu shell) — mała zmiana, ale dotyka istniejącego kodu.
- Stały sidenav bez możliwości zwijania — na małych ekranach nieergonomiczny. Akceptowalne w Sprint 01 (aplikacja desktopowa, brak wymagania mobile).
- Każde wywołanie filtrowania to request HTTP — przy wolnym łączu może być mniej responsywne niż client-side. Debounce 300ms minimalizuje liczbę requestów.

## Alternatywy rozważone

- **Inne biblioteki UI (PrimeNG, NGX Bootstrap)** — Angular Material jest oficjalnym wyborem, lepiej wspierany przez Angular team; odrzucone.
- **Motyw Deep Purple + Amber** — klasyczny Material, ale bardziej "developerski" wygląd; teal bardziej finansowy/korporacyjny; odrzucony.
- **Motyw Indigo (primary blue)** — rozważane, ale teal bardziej wyróżnia aplikację; odrzucony.
- **Eager-loaded routing** — wolniejszy initial load przy rozroście aplikacji; odrzucone.
- **Client-side filtrowanie** — niekompatybilne z paginacją server-side; odrzucone.
- **NgRx od razu** — YAGNI; odrzucone zgodnie z ADR-001.

## Linki

- Wymagania dotknięte: REQ-011, REQ-012, REQ-013, REQ-014, REQ-015
- Powiązane ADR: ADR-001
- Sprint: 01b
