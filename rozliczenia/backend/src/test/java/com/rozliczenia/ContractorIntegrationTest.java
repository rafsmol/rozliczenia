package com.rozliczenia;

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
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@Testcontainers
@ActiveProfiles("test")
@DisplayName("Testy integracyjne — kontrahenci")
class ContractorIntegrationTest {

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

    @Test
    @DisplayName("TC-C01: POST /api/v1/contractors tworzy kontrahenta i zwraca 201")
    void tc_c01_createContractor_returns201() throws Exception {
        mockMvc.perform(post("/api/v1/contractors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Acme Sp. z o.o."}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Acme Sp. z o.o."));
    }

    @Test
    @DisplayName("TC-C02: POST /api/v1/contractors z pustą nazwą zwraca 400")
    void tc_c02_createContractor_blankName_returns400() throws Exception {
        mockMvc.perform(post("/api/v1/contractors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": ""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.violations").isArray());
    }

    @Test
    @DisplayName("TC-C03: GET /api/v1/contractors zwraca listę kontrahentów")
    void tc_c03_findAll_returns200WithList() throws Exception {
        mockMvc.perform(post("/api/v1/contractors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Test Firma"}
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/contractors")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }
}
