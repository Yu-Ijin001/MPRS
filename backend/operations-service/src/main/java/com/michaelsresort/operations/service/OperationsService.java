package com.michaelsresort.operations.service;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.michaelsresort.operations.dto.DashboardStatsDto;
import com.michaelsresort.operations.dto.FacilityDto;
import com.michaelsresort.operations.model.Facility;
import com.michaelsresort.operations.model.ResortSetting;
import com.michaelsresort.operations.repository.FacilityRepository;
import com.michaelsresort.operations.repository.ResortSettingRepository;

import jakarta.annotation.PostConstruct;

@Service
public class OperationsService {

    private final FacilityRepository facilityRepository;
    private final ResortSettingRepository settingRepository;

    public OperationsService(FacilityRepository facilityRepository, ResortSettingRepository settingRepository) {
        this.facilityRepository = facilityRepository;
        this.settingRepository = settingRepository;
    }

    @PostConstruct
    public void seedInitialOperationsData() {
        if (facilityRepository.count() == 0) {
            Facility f1 = new Facility();
            f1.setFacilityId("fac_pool");
            f1.setName("Swimming Pool");
            f1.setCategory("Pool & Deck");
            f1.setDescription("Clean private swimming pool (4ft to 6ft depth) with shallow kiddie ledge, crystal-clear water with 24/7 continuous filtration, outdoor shower, and sun loungers.");
            f1.setStatus("Operational");
            f1.setBadge("Included in ₱5,500");
            f1.setImage("assets/images/fac_pool_real.jpg");
            f1.setDetailsJson("Continuous water filtration;;Non-slip pool deck;;Outdoor rinse shower;;4 loungers & parasols");
            facilityRepository.save(f1);

            Facility f2 = new Facility();
            f2.setFacilityId("fac_videoke");
            f2.setName("Videoke Sound System");
            f2.setCategory("Entertainment");
            f2.setDescription("Complete karaoke setup with latest updated 2026 song book, two wireless microphones, clear sound amplifiers, and flat-screen display.");
            f2.setStatus("Operational");
            f2.setBadge("Unlimited Use");
            f2.setImage("assets/images/fac_videoke_real.jpg");
            f2.setDetailsJson("Updated 2026 songbook;;Dual wireless mics;;HD monitor display;;Sound volume controls");
            facilityRepository.save(f2);

            Facility f3 = new Facility();
            f3.setFacilityId("fac_kitchen");
            f3.setName("Kitchen with Stove");
            f3.setCategory("Cooking & Dining");
            f3.setDescription("Dedicated cooking facility equipped with heavy-duty 2-burner gas stove, spacious stainless food prep counters, washing sink, large refrigerator, and grill area.");
            f3.setStatus("Operational");
            f3.setBadge("LPG Gas Included");
            f3.setImage("assets/images/fac_kitchen_real.jpg");
            f3.setDetailsJson("2-burner heavy duty gas stove;;LPG gas provided;;Two-door refrigerator;;Spacious wash sink & counters");
            facilityRepository.save(f3);

            Facility f4 = new Facility();
            f4.setFacilityId("fac_common");
            f4.setName("Spacious Common Area");
            f4.setCategory("Lounge & Pavilion");
            f4.setDescription("Open-air covered pavilion with durable wooden family dining tables and chairs for up to 30 people, ambient lighting, ceiling fans, and refreshing pool view.");
            f4.setStatus("Operational");
            f4.setBadge("Seats 30 Guests");
            f4.setImage("assets/images/fac_pavilion_real.jpg");
            f4.setDetailsJson("Covered from sun and rain;;3 large solid dining tables;;Ceiling fans & warm lighting;;Scenic pool & garden view");
            facilityRepository.save(f4);

            Facility f5 = new Facility();
            f5.setFacilityId("fac_restroom");
            f5.setName("Restroom & Shower");
            f5.setCategory("Sanitation");
            f5.setDescription("Spotless, sanitized private restrooms with shower cubicles, toilet with bidet, hand wash sink, and changing area for guests.");
            f5.setStatus("Operational");
            f5.setBadge("Sanitized Daily");
            f5.setImage("assets/images/fac_restroom_real.jpg");
            f5.setDetailsJson("Separate shower and toilet stalls;;Hygienic bidet spray;;Vanity mirror & wash sink;;Dedicated changing area");
            facilityRepository.save(f5);
        }

        if (settingRepository.count() == 0) {
            settingRepository.save(new ResortSetting("name", "Michael's Private Resort"));
            settingRepository.save(new ResortSetting("tagline", "Your private place to swim, relax, and enjoy the day."));
            settingRepository.save(new ResortSetting("type", "Day-use Private Resort"));
            settingRepository.save(new ResortSetting("hours", "8:00 AM – 8:00 PM"));
            settingRepository.save(new ResortSetting("durationHours", "12"));
            settingRepository.save(new ResortSetting("rate", "5500"));
            settingRepository.save(new ResortSetting("downpayment", "1500"));
            settingRepository.save(new ResortSetting("capacity", "Up to 30 Guests"));
            settingRepository.save(new ResortSetting("location", "Purok 3, Barangay San Jose, Antipolo, Rizal"));
            settingRepository.save(new ResortSetting("contactPhone", "(0916) 520 3311"));
            settingRepository.save(new ResortSetting("contactEmail", "michaels.privateresort@gmail.com"));
            settingRepository.save(new ResortSetting("gcashNumber", "(0916) 520 3311 (FR****S CL***E E.)"));
            settingRepository.save(new ResortSetting("notes", "Strictly day-use only. No overnight stays. No sleeping rooms or accommodations."));
        }
    }

    public List<FacilityDto> getAllFacilities() {
        return facilityRepository.findAll().stream()
                .map(FacilityDto::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public FacilityDto updateFacilityStatus(String facilityId, String status) {
        Facility f = facilityRepository.findByFacilityId(facilityId)
                .orElseThrow(() -> new NoSuchElementException("Facility not found: " + facilityId));
        f.setStatus(status);
        return new FacilityDto(facilityRepository.save(f));
    }

    public Map<String, String> getResortSettings() {
        return settingRepository.findAll().stream()
                .collect(Collectors.toMap(ResortSetting::getSettingKey, ResortSetting::getSettingValue, (s1, s2) -> s1));
    }

    @Transactional
    public void updateResortSetting(String key, String value) {
        String safeValue = value != null ? value : "";
        ResortSetting setting = settingRepository.findBySettingKey(key)
                .orElse(new ResortSetting(key, safeValue));
        setting.setSettingValue(safeValue);
        settingRepository.save(setting);
    }

    public DashboardStatsDto getDashboardStats() {
        DashboardStatsDto stats = new DashboardStatsDto();
        stats.setTodayReservations(1);
        stats.setPendingRequests(1);
        stats.setConfirmedBookings(2);
        stats.setTotalCustomers(3);
        stats.setTodayRevenue(5500.0);
        stats.setTotalRevenue(7500.0);
        stats.setGcashPayments(3);
        stats.setCashPayments(0);
        return stats;
    }

    @Transactional
    public void resetDemoData() {
        facilityRepository.deleteAll();
        settingRepository.deleteAll();
        seedInitialOperationsData();
    }
}
