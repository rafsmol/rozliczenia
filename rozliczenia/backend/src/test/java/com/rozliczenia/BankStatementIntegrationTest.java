package com.rozliczenia;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@Testcontainers
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@DisplayName("Testy integracyjne — wyciągi bankowe")
class BankStatementIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("rozliczenia_test")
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

    // Stan współdzielony między testami w ramach jednego uruchomienia klasy
    static Long statementId;
    static Long contractorId;
    static Long itemId;

    @Test
    @Order(1)
    @DisplayName("TC-BS01: POST /api/v1/contractors — tworzy kontrahenta potrzebnego w dalszych testach")
    void tc_bs01_createContractor() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/contractors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Jan Kowalski"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        contractorId = body.get("id").asLong();
        assertThat(contractorId).isPositive();
    }

    @Test
    @Order(2)
    @DisplayName("TC-BS02: POST /api/v1/bank-statements — tworzy wyciąg ze statusem W")
    void tc_bs02_createStatement_returns201WithStatusW() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/bank-statements")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "statementDate": "2024-01-31",
                                  "statementNumber": "WYC/2024/001",
                                  "currency": "PLN",
                                  "iban": "PL61109010140000071219812874",
                                  "balanceOpening": "1000.00",
                                  "balanceClosing": "1500.00",
                                  "notes": "Wyciąg testowy"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.status").value("W"))
                .andExpect(jsonPath("$.statementNumber").value("WYC/2024/001"))
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        statementId = body.get("id").asLong();
        assertThat(statementId).isPositive();
    }

    @Test
    @Order(3)
    @DisplayName("TC-BS03: POST /api/v1/bank-statements z nieprawidłowym IBAN zwraca 400")
    void tc_bs03_createStatement_invalidIban_returns400() throws Exception {
        mockMvc.perform(post("/api/v1/bank-statements")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "statementDate": "2024-01-31",
                                  "statementNumber": "WYC/2024/BAD",
                                  "currency": "PLN",
                                  "iban": "PL00000000000000000000000000",
                                  "balanceOpening": "1000.00",
                                  "balanceClosing": "1500.00"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.violations").isArray());
    }

    @Test
    @Order(4)
    @DisplayName("TC-BS04: GET /api/v1/bank-statements/{id} — zwraca nagłówek i puste sumy")
    void tc_bs04_getById_returns200WithEmptyTotals() throws Exception {
        mockMvc.perform(get("/api/v1/bank-statements/{id}", statementId)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(statementId))
                .andExpect(jsonPath("$.status").value("W"))
                .andExpect(jsonPath("$.itemCount").value(0))
                .andExpect(jsonPath("$.depositCount").value(0))
                .andExpect(jsonPath("$.withdrawalCount").value(0))
                .andExpect(jsonPath("$.items").isArray());
    }

    @Test
    @Order(5)
    @DisplayName("TC-BS05: PUT /api/v1/bank-statements/{id} — edytuje nagłówek wyciągu")
    void tc_bs05_updateStatement_returns200() throws Exception {
        mockMvc.perform(put("/api/v1/bank-statements/{id}", statementId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "statementDate": "2024-01-31",
                                  "statementNumber": "WYC/2024/001-EDIT",
                                  "currency": "PLN",
                                  "iban": "PL61109010140000071219812874",
                                  "balanceOpening": "1000.00",
                                  "notes": "Zaktualizowany"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statementNumber").value("WYC/2024/001-EDIT"))
                .andExpect(jsonPath("$.balanceClosing").value(1000.00));
    }

    @Test
    @Order(6)
    @DisplayName("TC-BS06: POST /api/v1/bank-statements/{id}/items — dodaje pozycję wyciągu")
    void tc_bs06_addItem_returns201() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/bank-statements/{id}/items", statementId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("""
                                {
                                  "contractorId": %d,
                                  "itemNumber": 1,
                                  "type": "W",
                                  "amount": "500.00",
                                  "title": "Wpłata gotówkowa",
                                  "transactionDate": "2024-01-15",
                                  "bookingDate": "2024-01-15",
                                  "entryDate": "2024-01-15"
                                }
                                """, contractorId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.type").value("W"))
                .andExpect(jsonPath("$.status").value("W"))
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        itemId = body.get("id").asLong();
        assertThat(itemId).isPositive();
    }

    @Test
    @Order(7)
    @DisplayName("TC-BS07: GET /api/v1/bank-statements/{id} — poprawne sumy po dodaniu pozycji")
    void tc_bs07_getById_returnsCorrectTotals() throws Exception {
        mockMvc.perform(get("/api/v1/bank-statements/{id}", statementId)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(1))
                .andExpect(jsonPath("$.depositCount").value(1))
                .andExpect(jsonPath("$.depositTotal").value(500.00))
                .andExpect(jsonPath("$.withdrawalCount").value(0))
                .andExpect(jsonPath("$.items").isArray());
    }

    @Test
    @Order(8)
    @DisplayName("TC-BS08: POST /api/v1/bank-statements/{id}/approve — zatwierdza wyciąg, status Z")
    void tc_bs08_approve_returns200WithStatusZ() throws Exception {
        mockMvc.perform(post("/api/v1/bank-statements/{id}/approve", statementId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Z"));
    }

    @Test
    @Order(9)
    @DisplayName("TC-BS09: POST /api/v1/bank-statements/{id}/approve ponownie — zwraca 422")
    void tc_bs09_approveAgain_returns422() throws Exception {
        mockMvc.perform(post("/api/v1/bank-statements/{id}/approve", statementId))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.type").value("urn:rozliczenia:error:invalid-statement-status"));
    }

    @Test
    @Order(10)
    @DisplayName("TC-BS10: POST /api/v1/bank-statements/{id}/cancel na statusie Z — zwraca 422")
    void tc_bs10_cancelApproved_returns422() throws Exception {
        mockMvc.perform(post("/api/v1/bank-statements/{id}/cancel", statementId))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.type").value("urn:rozliczenia:error:invalid-statement-status"));
    }

    @Test
    @Order(11)
    @DisplayName("TC-BS11: DELETE /api/v1/bank-statements/{id}/items/{itemId} na statusie Z — zwraca 422")
    void tc_bs11_deleteItemOnApprovedStatement_returns422() throws Exception {
        mockMvc.perform(delete("/api/v1/bank-statements/{id}/items/{itemId}", statementId, itemId))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.type").value("urn:rozliczenia:error:invalid-statement-status"));
    }

    @Test
    @Order(12)
    @DisplayName("TC-BS12: GET /api/v1/bank-statements/{id} dla nieistniejącego id — zwraca 404")
    void tc_bs12_getById_nonExistent_returns404() throws Exception {
        mockMvc.perform(get("/api/v1/bank-statements/{id}", 999999L)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.type").value("urn:rozliczenia:error:statement-not-found"));
    }

    @Test
    @Order(13)
    @DisplayName("TC-BS13: GET /api/v1/bank-statements — zwraca stronę z wyciągami")
    void tc_bs13_findAll_returns200WithPage() throws Exception {
        mockMvc.perform(get("/api/v1/bank-statements")
                        .param("page", "0")
                        .param("size", "20")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.totalElements").isNumber())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20));
    }
}
