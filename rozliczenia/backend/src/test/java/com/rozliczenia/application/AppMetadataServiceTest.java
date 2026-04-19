package com.rozliczenia.application;

import com.rozliczenia.domain.AppMetadata;
import com.rozliczenia.domain.AppMetadataPort;
import com.rozliczenia.domain.VersionNotFoundException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.OffsetDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("AppMetadataService — testy jednostkowe")
class AppMetadataServiceTest {

    @Mock
    private AppMetadataPort appMetadataPort;

    @InjectMocks
    private AppMetadataService appMetadataService;

    @Test
    @DisplayName("getVersion() zwraca wartość gdy wpis 'version' istnieje w bazie")
    void getVersion_returnsVersion_whenVersionKeyExists() {
        AppMetadata metadata = new AppMetadata(1L, "version", "0.0.1-SNAPSHOT", OffsetDateTime.now());
        when(appMetadataPort.findByKey("version")).thenReturn(Optional.of(metadata));

        String version = appMetadataService.getVersion();

        assertThat(version).isEqualTo("0.0.1-SNAPSHOT");
        verify(appMetadataPort).findByKey("version");
    }

    @Test
    @DisplayName("getVersion() rzuca VersionNotFoundException gdy wpis 'version' nie istnieje")
    void getVersion_throwsVersionNotFoundException_whenVersionKeyMissing() {
        when(appMetadataPort.findByKey("version")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> appMetadataService.getVersion())
                .isInstanceOf(VersionNotFoundException.class)
                .hasMessageContaining("version");

        verify(appMetadataPort).findByKey("version");
    }
}
