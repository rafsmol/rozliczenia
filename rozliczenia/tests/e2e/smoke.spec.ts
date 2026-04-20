import { test, expect } from '@playwright/test';

/**
 * TC-004: Happy path — frontend pokazuje wersję pobraną z bazy danych.
 *
 * Warunek wstępny: środowisko k8s OrbStack uruchomione, wszystkie pody Running.
 * BASE_URL wskazuje na frontendowy Service (domyślnie http://localhost:80).
 *
 * Weryfikuje:
 * - REQ-004 (widok Hello World z wersją)
 * - REQ-005 (E2E smoke test)
 */
test('TC-004: frontend pokazuje wersję z bazy danych', async ({ page }) => {
  await page.goto('/');

  // Czekamy na zniknięcie stanu ładowania — bez Thread.sleep
  await expect(page.getByText(/Ładowanie/)).not.toBeVisible({ timeout: 15_000 });

  // Weryfikujemy tekst z wersją
  await expect(page.getByText(/Rozliczenia — wersja/)).toBeVisible();
  await expect(page.getByText(/0\.0\.1-SNAPSHOT/)).toBeVisible();

  // Nie powinno być widocznego alertu błędu
  await expect(page.getByRole('alert')).not.toBeVisible();
});

/**
 * TC-005: Error path — frontend pokazuje czytelny komunikat błędu gdy backend jest niedostępny.
 *
 * Symulujemy niedostępność backendu przez przerwanie requesta do /api/v1/version
 * (page.route abort) zamiast polegać na stanie infry — test jest izolowany i powtarzalny.
 *
 * Weryfikuje:
 * - REQ-003 (brak rekordu w DB → czytelny błąd, nie stacktrace)
 * - REQ-004 (backend zwraca błąd → widoczny komunikat, nie pusta strona)
 */
test('TC-005: frontend pokazuje komunikat błędu gdy backend niedostępny', async ({ page }) => {
  // Przechwytujemy request do API i przerywamy go — symulacja niedostępności backendu
  await page.route('/api/v1/version', (route) => route.abort('failed'));

  await page.goto('/');

  // Czekamy na zniknięcie stanu ładowania
  await expect(page.getByText(/Ładowanie/)).not.toBeVisible({ timeout: 15_000 });

  // Powinien pojawić się element z role="alert" (dostępność)
  await expect(page.getByRole('alert')).toBeVisible();

  // Tytuł błędu musi być widoczny
  await expect(page.getByText(/Nie można pobrać wersji aplikacji/)).toBeVisible();

  // Strona nie może być pusta — jakiś komunikat musi być
  const bodyText = await page.locator('body').textContent();
  expect(bodyText?.trim().length).toBeGreaterThan(0);

  // Wersja nie powinna być wyświetlona
  await expect(page.getByText(/Rozliczenia — wersja/)).not.toBeVisible();
});
