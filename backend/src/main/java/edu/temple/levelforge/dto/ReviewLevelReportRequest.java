
package edu.temple.levelforge.dto;

public record ReviewLevelReportRequest(
        String status,
        String moderatorNote,
        boolean unpublishLevel
) {}
