
package edu.temple.levelforge.dto;

public record CreateLevelReportRequest(
        String levelSlug,
        String reason
) {}
