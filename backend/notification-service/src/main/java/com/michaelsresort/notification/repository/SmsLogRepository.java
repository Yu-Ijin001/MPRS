package com.michaelsresort.notification.repository;

import com.michaelsresort.notification.model.SmsLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SmsLogRepository extends JpaRepository<SmsLog, Long> {
    List<SmsLog> findByPhoneOrderByCreatedAtDesc(String phone);
    List<SmsLog> findAllByOrderByCreatedAtDesc();
}
