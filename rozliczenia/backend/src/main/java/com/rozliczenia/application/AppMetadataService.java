package com.rozliczenia.application;

import com.rozliczenia.domain.AppMetadata;
import com.rozliczenia.domain.AppMetadataPort;
import com.rozliczenia.domain.VersionNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Serwis aplikacyjny obsluguiący use-case pobierania wersji aplikacji.
 * Zależy od portu domenowego (AppMetadataPort), nie od szczegółów JPA.
 */
@Service
public class AppMetadataService {

    private static final Logger log = LoggerFactory.getLogger(AppMetadataService.class);
    private static final String VERSION_KEY = "version";

    private final AppMetadataPort appMetadataPort;

    public AppMetadataService(AppMetadataPort appMetadataPort) {
        this.appMetadataPort = appMetadataPort;
    }

    @Transactional(readOnly = true)
    public String getVersion() {
        log.debug("Pobieranie wersji aplikacji z bazy danych");
        AppMetadata metadata = appMetadataPort.findByKey(VERSION_KEY)
                .orElseThrow(() -> {
                    log.error("Brak wpisu '{}' w tabeli app_metadata", VERSION_KEY);
                    return new VersionNotFoundException();
                });
        log.debug("Pobrano wersje: {}", metadata.value());
        return metadata.value();
    }
}
