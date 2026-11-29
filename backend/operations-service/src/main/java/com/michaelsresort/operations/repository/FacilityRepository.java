package com.michaelsresort.operations.repository;

import com.michaelsresort.operations.model.Facility;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface FacilityRepository extends JpaRepository<Facility, Long> {
    Optional<Facility> findByFacilityId(String facilityId);
}
