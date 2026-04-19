package com.rozliczenia.infrastructure;

import com.rozliczenia.domain.AppMetadata;
import com.rozliczenia.domain.AppMetadataPort;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Adapter implementujący port domenowy AppMetadataPort.
 * Mapuje encje JPA na obiekty domenowe — domena pozostaje czysta.
 */
@Repository
public class AppMetadataRepository implements AppMetadataPort {

    private final AppMetadataJpaRepository jpaRepository;

    public AppMetadataRepository(AppMetadataJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public Optional<AppMetadata> findByKey(String key) {
        return jpaRepository.findByKey(key)
                .map(entity -> new AppMetadata(
                        entity.getId(),
                        entity.getKey(),
                        entity.getValue(),
                        entity.getCreatedAt()
                ));
    }
}
