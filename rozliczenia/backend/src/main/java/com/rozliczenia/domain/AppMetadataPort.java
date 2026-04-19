package com.rozliczenia.domain;

import java.util.Optional;

/**
 * Port (interfejs wychodzacy) dla repozytorium metadanych aplikacji.
 * Zdefiniowany w domenie — implementowany przez infrastrukture (adapter).
 */
public interface AppMetadataPort {

    Optional<AppMetadata> findByKey(String key);
}
