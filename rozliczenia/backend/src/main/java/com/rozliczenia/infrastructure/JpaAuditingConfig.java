package com.rozliczenia.infrastructure;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.auditing.DateTimeProvider;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

import java.time.OffsetDateTime;
import java.util.Optional;

@Configuration
@EnableJpaAuditing(auditorAwareRef = "auditorProvider", dateTimeProviderRef = "auditingDateTimeProvider")
class JpaAuditingConfig {

    @Bean
    AuditorAware<String> auditorProvider() {
        // Brak autentykacji w tym sprincie — zawsze "system"
        return () -> Optional.of("system");
    }

    @Bean
    DateTimeProvider auditingDateTimeProvider() {
        // Dostarczamy OffsetDateTime — Spring Data Auditing wymaga jawnego providera
        // gdy pola audytowe są zadeklarowane jako OffsetDateTime (nie LocalDateTime)
        return () -> Optional.of(OffsetDateTime.now());
    }
}
