package com.michaelsresort.operations.dto;

import com.michaelsresort.operations.model.Facility;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public class FacilityDto {
    private String id;
    private String name;
    private String category;
    private String description;
    private String status;
    private String badge;
    private String image;
    private List<String> details;

    public FacilityDto() {}

    public FacilityDto(Facility f) {
        this.id = f.getFacilityId();
        this.name = f.getName();
        this.category = f.getCategory();
        this.description = f.getDescription();
        this.status = f.getStatus();
        this.badge = f.getBadge();
        this.image = f.getImage();
        if (f.getDetailsJson() != null && !f.getDetailsJson().isBlank()) {
            this.details = Arrays.asList(f.getDetailsJson().split(";;"));
        } else {
            this.details = Collections.emptyList();
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getBadge() { return badge; }
    public void setBadge(String badge) { this.badge = badge; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public List<String> getDetails() { return details; }
    public void setDetails(List<String> details) { this.details = details; }
}
