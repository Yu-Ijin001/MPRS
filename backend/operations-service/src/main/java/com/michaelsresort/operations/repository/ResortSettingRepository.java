package com.michaelsresort.operations.repository;

import com.michaelsresort.operations.model.ResortSetting;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ResortSettingRepository extends JpaRepository<ResortSetting, Long> {
    Optional<ResortSetting> findBySettingKey(String settingKey);
}
