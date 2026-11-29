package com.michaelsresort.notification.repository;

import com.michaelsresort.notification.model.AdminAlert;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AdminAlertRepository extends JpaRepository<AdminAlert, Long> {
    Optional<AdminAlert> findByAlertRef(String alertRef);
    List<AdminAlert> findAllByOrderByCreatedAtDesc();
    long countByUnreadTrue();
}
