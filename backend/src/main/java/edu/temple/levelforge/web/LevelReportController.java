
package edu.temple.levelforge.web;

import edu.temple.levelforge.dto.CreateLevelReportRequest;
import edu.temple.levelforge.dto.ReviewLevelReportRequest;
import edu.temple.levelforge.model.LevelReport;
import edu.temple.levelforge.service.LevelReportService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class LevelReportController {

    private final LevelReportService reports;

    public LevelReportController(LevelReportService reports) {
        this.reports = reports;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LevelReport create(
            @RequestBody CreateLevelReportRequest request,
            Principal principal
    ) {
        return reports.create(
                principal == null ? null : principal.getName(),
                request
        );
    }

    @GetMapping
    public List<LevelReport> list(Principal principal) {
        return reports.list(
                principal == null ? null : principal.getName()
        );
    }

    @PatchMapping("/{id}")
    public LevelReport review(
            @PathVariable Long id,
            @RequestBody ReviewLevelReportRequest request,
            Principal principal
    ) {
        return reports.review(
                id,
                principal == null ? null : principal.getName(),
                request
        );
    }
}
