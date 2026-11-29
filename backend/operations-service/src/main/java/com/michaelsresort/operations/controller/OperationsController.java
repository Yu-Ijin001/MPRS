package com.michaelsresort.operations.controller;

import com.michaelsresort.operations.dto.*;
import com.michaelsresort.operations.service.OperationsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/operations")
public class OperationsController {

    private final OperationsService operationsService;

    public OperationsController(OperationsService operationsService) {
        this.operationsService = operationsService;
    }

    @GetMapping("/facilities")
    public ResponseEntity<List<FacilityDto>> getFacilities() {
        return ResponseEntity.ok(operationsService.getAllFacilities());
    }

    @PutMapping("/facilities/{facilityId}/status")
    public ResponseEntity<FacilityDto> updateFacilityStatus(
            @PathVariable("facilityId") String facilityId,
            @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "Operational");
        return ResponseEntity.ok(operationsService.updateFacilityStatus(facilityId, status));
    }

    @GetMapping("/settings")
    public ResponseEntity<Map<String, String>> getSettings() {
        return ResponseEntity.ok(operationsService.getResortSettings());
    }

    @PutMapping("/settings")
    public ResponseEntity<?> updateSetting(@RequestBody Map<String, String> body) {
        body.forEach(operationsService::updateResortSetting);
        return ResponseEntity.ok(Map.of("success", true, "message", "Settings updated successfully."));
    }

    @GetMapping("/dashboard-stats")
    public ResponseEntity<DashboardStatsDto> getDashboardStats() {
        return ResponseEntity.ok(operationsService.getDashboardStats());
    }

    @PostMapping("/reset")
    public ResponseEntity<?> resetDemoData() {
        operationsService.resetDemoData();
        return ResponseEntity.ok(Map.of("success", true, "message", "Operational demo data reset successfully."));
    }
}
