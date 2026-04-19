package com.rozliczenia.api;

import com.rozliczenia.application.AppMetadataService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Kontroler REST obsługujący endpoint wersji aplikacji.
 * Kontrakt: GET /api/v1/version → {"version": "x.y.z"}
 */
@RestController
@RequestMapping("/api/v1")
public class VersionController {

    private static final Logger log = LoggerFactory.getLogger(VersionController.class);

    private final AppMetadataService appMetadataService;

    public VersionController(AppMetadataService appMetadataService) {
        this.appMetadataService = appMetadataService;
    }

    @GetMapping("/version")
    public ResponseEntity<VersionResponse> getVersion() {
        log.info("Zadanie GET /api/v1/version");
        String version = appMetadataService.getVersion();
        return ResponseEntity.ok(new VersionResponse(version));
    }
}
