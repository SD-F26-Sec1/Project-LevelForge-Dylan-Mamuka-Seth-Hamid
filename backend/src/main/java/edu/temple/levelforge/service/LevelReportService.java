
package edu.temple.levelforge.service;

import edu.temple.levelforge.dto.CreateLevelReportRequest;
import edu.temple.levelforge.dto.ReviewLevelReportRequest;
import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.model.LevelReport;
import edu.temple.levelforge.repo.LevelReportRepository;
import edu.temple.levelforge.repo.LevelRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class LevelReportService {

    private static final Set<String> REVIEW_STATUSES =
            Set.of("UNDER_REVIEW", "RESOLVED", "REJECTED");

    private final LevelReportRepository reports;
    private final LevelRepository levels;
    private final Set<String> moderators;
    private final Clock clock;

    public LevelReportService(
            LevelReportRepository reports,
            LevelRepository levels,
            @Value("${levelforge.moderators:}") String moderatorNames
    ) {
        this.reports = reports;
        this.levels = levels;
        this.clock = Clock.systemUTC();

        this.moderators = Arrays.stream(moderatorNames.split(","))
                .map(String::trim)
                .filter(name -> !name.isEmpty())
                .map(name -> name.toLowerCase(Locale.ROOT))
                .collect(Collectors.toUnmodifiableSet());
    }

    public LevelReport create(
            String reporter,
            CreateLevelReportRequest request
    ) {
        if (reporter == null || reporter.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Log in to report a level."
            );
        }

        if (request == null
                || request.levelSlug() == null
                || request.levelSlug().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose a level to report."
            );
        }

        String reason = request.reason() == null
                ? ""
                : request.reason().trim();

        if (reason.length() < 10 || reason.length() > 1000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Explain the issue in 10 to 1000 characters."
            );
        }

        LevelDocument level = levels.findById(request.levelSlug())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Level not found."
                ));

        if (!level.isPublished()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only published levels can be reported."
            );
        }

        LevelReport report = new LevelReport(
                level.getSlug(),
                level.getName(),
                reporter,
                reason,
                Instant.now(clock)
        );

        return reports.save(report);
    }

    public List<LevelReport> list(String username) {
        requireModerator(username);
        return reports.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public LevelReport review(
            Long reportId,
            String moderator,
            ReviewLevelReportRequest request
    ) {
        requireModerator(moderator);

        if (request == null || request.status() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose a review status."
            );
        }

        String status = request.status()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (!REVIEW_STATUSES.contains(status)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Status must be UNDER_REVIEW, RESOLVED, or REJECTED."
            );
        }

        String note = request.moderatorNote() == null
                ? ""
                : request.moderatorNote().trim();

        if (note.length() > 1000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Moderator notes cannot exceed 1000 characters."
            );
        }

        LevelReport report = reports.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Report not found."
                ));

        if (request.unpublishLevel()) {
            LevelDocument level = levels.findById(report.getLevelSlug())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Reported level no longer exists."
                    ));

            level.setPublished(false);
            levels.save(level);
        }

        report.review(
                status,
                moderator,
                note,
                Instant.now(clock)
        );

        return reports.save(report);
    }

    public boolean isModerator(String username) {
        return username != null
                && moderators.contains(username.toLowerCase(Locale.ROOT));
    }

    private void requireModerator(String username) {
        if (!isModerator(username)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Moderator access is required."
            );
        }
    }
}
