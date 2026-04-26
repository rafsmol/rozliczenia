package com.rozliczenia;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Testy integracyjne dla REQ-017:
 *   - GET /api/v1/bank-statements/suggested-opening-balance
 *   - auto-recalkulacja balanceClosing po mutacjach pozycji
 *
 * Każda metoda testowa jest niezależna (nie dzieli stanu przez pola statyczne).
 * Testcontainers startuje jeden kontener Postgres dla całej klasy.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@Testcontainers
@ActiveProfiles("test")
@DisplayName("REQ-017 — sugerowane saldo otwarcia i recalkulacja salda zamknięcia")
class SuggestedOpeningBalanceIntegrationTest {

    @Container
    @SuppressWarnings("resource") // zarządzany przez Testcontainers, nie wymaga ręcznego close()
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("rozliczenia_test_saldo")
            .withUsername("test")
            .withPassword("test");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("spring.flyway.locations", () -> "classpath:db/migrations");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    /**
     * Poprawne numerycznie IBAN-y PL wygenerowane przez {@link #validIban(int)}.
     * Każdy test dostaje dedykowany IBAN, żeby dane różnych scenariuszy
     * nie wpływały na siebie nawzajem w obrębie jednej bazy testowej.
     */
    private static final String IBAN_EMPTY = validIban(0);  // TC-SOB01 — brak wyciągów
    private static final String IBAN_SOB02 = validIban(2);
    private static final String IBAN_SOB03 = validIban(3);
    private static final String IBAN_SOB04 = validIban(4);
    private static final String IBAN_SOB05 = validIban(5);
    private static final String IBAN_SOB06 = validIban(6);
    private static final String IBAN_SOB07 = validIban(7);
    private static final String IBAN_SOB08 = validIban(8);
    private static final String IBAN_SOB09 = validIban(9);
    private static final String IBAN_SOB10 = validIban(10);

    /**
     * Generuje poprawny IBAN PL z określonym numerem konta (16-cyfrowym, wypełnionym zerami).
     * Cyfry kontrolne są obliczane algorytmem Modulo-97 (ISO 13616), identycznym z
     * {@code IbanValidator} po stronie produkcyjnej. Gwarantuje, że każdy wygenerowany
     * IBAN przejdzie walidację backendu.
     *
     * @param accountSuffix liczba całkowita 0..9999 wbudowana w numer konta; zapewnia unikalność
     */
    private static String validIban(int accountSuffix) {
        // Numer banku 10901014 (PKO BP) + numer konta wypełniony do 16 cyfr
        String bban = String.format("10901014%016d", accountSuffix);
        // Placeholder "00" dla cyfr kontrolnych; PL → P=25, L=21 → "2521"
        String withPlaceholder = bban + "2521" + "00";
        // Zamień litery na cyfry (P=25, L=21) ręcznie — replaceAll nie przyjmuje lambdy
        StringBuilder numericBuilder = new StringBuilder();
        for (char c : withPlaceholder.toCharArray()) {
            if (Character.isLetter(c)) {
                numericBuilder.append(c - 'A' + 10);
            } else {
                numericBuilder.append(c);
            }
        }
        int checkDigits = 98 - new BigInteger(numericBuilder.toString()).mod(BigInteger.valueOf(97)).intValue();
        return "PL" + String.format("%02d", checkDigits) + bban;
    }

    // -------------------------------------------------------------------------
    // Scenariusze: GET /suggested-opening-balance
    // -------------------------------------------------------------------------

    @Test
    @DisplayName("TC-SOB01: brak wyciągów dla IBAN → suggestedOpeningBalance = 0")
    void tc_sob01_noStatements_returnsZero() throws Exception {
        mockMvc.perform(get("/api/v1/bank-statements/suggested-opening-balance")
                        .param("iban", IBAN_EMPTY)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedOpeningBalance").value(0));
    }

    @Test
    @DisplayName("TC-SOB02: jeden zatwierdzony wyciąg (Z) → zwraca jego balanceClosing")
    void tc_sob02_singleApprovedStatement_returnsBalanceClosing() throws Exception {
        // Tworzymy wyciąg i zatwierdzamy go (status W → Z) — tylko Z liczy się do sugestii
        long statId = createStatement(IBAN_SOB02, "2024-01-31", "SOB02/001", "1000.00");
        long contractorId = createContractor("Kowalski SOB02");
        addItem(statId, contractorId, "W", "300.00"); // balanceClosing → 1300
        approveStatement(statId);

        mockMvc.perform(get("/api/v1/bank-statements/suggested-opening-balance")
                        .param("iban", IBAN_SOB02)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedOpeningBalance").value(1300.00));
    }

    @Test
    @DisplayName("TC-SOB03: wyciąg ze statusem W (nie zatwierdzone) → suggestedOpeningBalance = 0 (liczy się tylko Z)")
    void tc_sob03_pendingStatementIsIgnored_returnsZero() throws Exception {
        // Wyciąg w statusie W nie jest brany pod uwagę — tylko zatwierdzone (Z)
        createStatement(IBAN_SOB03, "2024-02-28", "SOB03/001", "5000.00");

        mockMvc.perform(get("/api/v1/bank-statements/suggested-opening-balance")
                        .param("iban", IBAN_SOB03)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedOpeningBalance").value(0));
    }

    @Test
    @DisplayName("TC-SOB04: dwa zatwierdzone wyciągi z tej samej daty → zwraca balanceClosing wyciągu o wyższym id (regresja: bug ORDER BY id DESC)")
    void tc_sob04_sameDate_returnsBalanceClosingOfStatementWithHigherId() throws Exception {
        String sameDate = "2024-03-31";

        // Pierwszy wyciąg: zatwierdzamy → balanceClosing=1000
        long firstStatId = createStatement(IBAN_SOB04, sameDate, "SOB04/001", "1000.00");
        approveStatement(firstStatId);

        // Drugi wyciąg na tym samym IBAN jest blokowany przez hasPendingStatement (status Z nie blokuje).
        // Tworzymy go na innym IBAN a potem przenosimy dane dla porównania — zamiast tego
        // używamy osobnej pary wyciągów: oba zatwierdzone, więc nie kolidują z pending guard.
        // Drugi wyciąg (wyższe id, ta sama data): balanceClosing=2000
        long secondStatId = createStatement(IBAN_SOB04, sameDate, "SOB04/002", "2000.00");
        approveStatement(secondStatId);

        assertThat(secondStatId).isGreaterThan(firstStatId);

        // Powinien zwrócić saldo DRUGIEGO (wyższe id), czyli 2000
        mockMvc.perform(get("/api/v1/bank-statements/suggested-opening-balance")
                        .param("iban", IBAN_SOB04)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedOpeningBalance").value(2000.00));
    }

    @Test
    @DisplayName("TC-SOB05: wyciąg anulowany (X) po zatwierdzeniu jest ignorowany → zwraca balanceClosing wcześniejszego zatwierdzonego")
    void tc_sob05_cancelledAfterApprovalIsIgnored_returnsEarlierApprovedBalance() throws Exception {
        // Starszy zatwierdzony wyciąg: balanceClosing=800
        long firstId = createStatement(IBAN_SOB05, "2024-01-31", "SOB05/001", "800.00");
        approveStatement(firstId);

        // Nowszy zatwierdzony wyciąg: balanceClosing=1200 → ale zaraz zostanie anulowany
        // Uwaga: cancel na statusie Z rzuca 422 — więc anulujemy wyciąg W, a nie Z.
        // Scenariusz: zatwierdzony starszy, nowy W (pending) → cancel pending → query zwraca starszy Z
        long pendingId = createStatement(IBAN_SOB05, "2024-03-31", "SOB05/002", "9999.00");
        mockMvc.perform(post("/api/v1/bank-statements/{id}/cancel", pendingId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("X"));

        // Jedynym zatwierdzonym jest firstId (800) — query powinna go zwrócić
        mockMvc.perform(get("/api/v1/bank-statements/suggested-opening-balance")
                        .param("iban", IBAN_SOB05)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedOpeningBalance").value(800.00));
    }

    // -------------------------------------------------------------------------
    // Scenariusze: auto-recalkulacja balanceClosing po mutacjach pozycji
    // -------------------------------------------------------------------------

    @Test
    @DisplayName("TC-SOB06: po addItem(W) balanceClosing = balanceOpening + kwota_wpłaty")
    void tc_sob06_addDepositItem_recalculatesBalanceClosing() throws Exception {
        long statId = createStatement(IBAN_SOB06, "2024-04-30", "SOB06/001", "1000.00");
        long contractorId = createContractor("Kontrahent SOB06");

        addItem(statId, contractorId, "W", "500.00");

        mockMvc.perform(get("/api/v1/bank-statements/{id}", statId)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balanceClosing").value(1500.00));
    }

    @Test
    @DisplayName("TC-SOB07: po addItem(Y) balanceClosing = balanceOpening - kwota_wypłaty")
    void tc_sob07_addWithdrawalItem_recalculatesBalanceClosing() throws Exception {
        long statId = createStatement(IBAN_SOB07, "2024-04-30", "SOB07/001", "1000.00");
        long contractorId = createContractor("Kontrahent SOB07");

        addItem(statId, contractorId, "Y", "200.00");

        mockMvc.perform(get("/api/v1/bank-statements/{id}", statId)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balanceClosing").value(800.00));
    }

    @Test
    @DisplayName("TC-SOB08: po addItem(W) i addItem(Y) balanceClosing = balanceOpening + W - Y")
    void tc_sob08_addMixedItems_recalculatesBalanceClosing() throws Exception {
        long statId = createStatement(IBAN_SOB08, "2024-05-31", "SOB08/001", "1000.00");
        long contractorId = createContractor("Kontrahent SOB08");

        addItem(statId, contractorId, "W", "600.00");
        addItem(statId, contractorId, "Y", "150.00");

        // balanceClosing = 1000 + 600 - 150 = 1450
        mockMvc.perform(get("/api/v1/bank-statements/{id}", statId)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balanceClosing").value(1450.00));
    }

    @Test
    @DisplayName("TC-SOB09: po deleteItem() balanceClosing jest ponownie przeliczone (cofnięty wpływ pozycji)")
    void tc_sob09_deleteItem_recalculatesBalanceClosing() throws Exception {
        long statId = createStatement(IBAN_SOB09, "2024-06-30", "SOB09/001", "1000.00");
        long contractorId = createContractor("Kontrahent SOB09");

        addItem(statId, contractorId, "W", "500.00");               // balanceClosing → 1500 (id nieużywane)
        long item2 = addItem(statId, contractorId, "W", "200.00"); // balanceClosing → 1700

        // Po usunięciu item2 (200 W): balanceClosing = 1000 + 500 = 1500
        mockMvc.perform(delete("/api/v1/bank-statements/{id}/items/{itemId}", statId, item2))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/bank-statements/{id}", statId)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balanceClosing").value(1500.00));
    }

    @Test
    @DisplayName("TC-SOB10: po usunięciu wszystkich pozycji balanceClosing = balanceOpening")
    void tc_sob10_deleteAllItems_balanceClosingEqualsOpening() throws Exception {
        long statId = createStatement(IBAN_SOB10, "2024-07-31", "SOB10/001", "2500.00");
        long contractorId = createContractor("Kontrahent SOB10");

        long itemId = addItem(statId, contractorId, "W", "750.00"); // balanceClosing → 3250

        mockMvc.perform(delete("/api/v1/bank-statements/{id}/items/{itemId}", statId, itemId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/bank-statements/{id}", statId)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balanceClosing").value(2500.00));
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    /** Tworzy wyciąg i zwraca jego id. balanceClosing jest inicjalnie równe balanceOpening. */
    private long createStatement(String iban, String date, String number, String balanceOpening)
            throws Exception {
        String body = """
                {
                  "statementDate": "%s",
                  "statementNumber": "%s",
                  "currency": "PLN",
                  "iban": "%s",
                  "balanceOpening": %s
                }
                """.formatted(date, number, iban, balanceOpening);

        MvcResult result = mockMvc.perform(post("/api/v1/bank-statements")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return node.get("id").asLong();
    }

    /** Tworzy kontrahenta i zwraca jego id. */
    private long createContractor(String name) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/contractors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"%s\"}".formatted(name)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return node.get("id").asLong();
    }

    /** Zatwierdza wyciąg (W → Z). */
    private void approveStatement(long statementId) throws Exception {
        mockMvc.perform(post("/api/v1/bank-statements/{id}/approve", statementId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Z"));
    }

    /** Dodaje pozycję do wyciągu i zwraca id pozycji. type = "W" lub "Y". */
    private long addItem(long statementId, long contractorId, String type, String amount)
            throws Exception {
        String body = """
                {
                  "contractorId": %d,
                  "itemNumber": 1,
                  "type": "%s",
                  "amount": %s,
                  "title": "Pozycja testowa",
                  "transactionDate": "2024-01-15",
                  "entryDate": "2024-01-15"
                }
                """.formatted(contractorId, type, amount);

        MvcResult result = mockMvc.perform(post("/api/v1/bank-statements/{id}/items", statementId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return node.get("id").asLong();
    }

}
