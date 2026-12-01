package edu.temple.levelforge.web;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.service.AuthenticationService;
import edu.temple.levelforge.service.LevelReportService;
import edu.temple.levelforge.service.LevelService;
import edu.temple.levelforge.service.LeaderboardService;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Level API. Reading and saving work for guests; publishing needs a logged in
 * user (a JWT in the Authorization header).
 */
@RestController
@RequestMapping("/api/levels")
public class LevelController {

    private final LevelService levels;
    private final AuthenticationService authenticationService;
    private final LevelReportService reports;
    private final LeaderboardService leaderboard;

    public LevelController(
            LevelService levels,
            AuthenticationService authenticationService,
            LevelReportService reports, LeaderboardService leaderboard) {
        this.levels = levels;
        this.authenticationService = authenticationService;
        this.reports = reports;
        this.leaderboard = leaderboard;
    }

    /**
     * List levels. {@code ?published=true} returns only public levels, newest
     * first. Without it, the list holds the levels this user may open: public
     * and guest levels plus their own drafts (moderators see everything).
     */
    @GetMapping
    public List<LevelDocument> list(@RequestParam(defaultValue = "false") boolean published, @RequestParam(required = false) String query, @RequestParam(required = false) Integer page) {
        if (page == null) {
            page = 1;
        }

        if (query == null) {
            String username = authenticationService.getUsername();
            return levels.list(published, username, reports.isModerator(username));
        } else {
            return levels.search(query, page);
        }
    }

    /**
     * Fetch one level by its slug. This is what a share link loads. Someone
     * else's unpublished level answers 404, so a level that was unpublished
     * (for example by a moderator) can't still be played through its link.
     */
    @GetMapping("/{slug}")
    public ResponseEntity<LevelDocument> get(@PathVariable String slug) {
        String username = authenticationService.getUsername();
        return levels.findVisible(slug, username, reports.isModerator(username))
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /** Create or overwrite a level. */
    @PostMapping
    public LevelDocument save(@RequestBody LevelDocument level) {
        return levels.save(level, authenticationService.getUsername());
    }

    /** Make a level public so it shows in the gallery and its share link works. */
    @PostMapping("/{slug}/publish")
    public LevelDocument publish(@PathVariable String slug) {
        return levels.publish(slug, authenticationService.getUsername());
    }

    /** Count one play. The frontend calls this at the start of every run, including restarts. */
    @PostMapping("/{slug}/play")
    public java.util.Map<String, Integer> play(@PathVariable String slug) {
        return java.util.Map.of("plays", levels.recordPlay(slug));
    }

    /** Count one successful run and update the level's best time. */
    @PostMapping("/{slug}/clear")
    public LevelDocument clear(@PathVariable String slug, @RequestBody java.util.Map<String, Long> body) {
        Long timeMs = body.get("timeMs");
        if (timeMs == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Completion time is required.");
        }
        return leaderboard.recordClear(slug, timeMs, authenticationService.getUsername());
    }

    @GetMapping("/{slug}/leaderboard")
    public List<LeaderboardService.Entry> leaderboard(@PathVariable String slug) {
        return leaderboard.topTen(slug);
    }

    /** Delete a level owned by the logged-in creator. */
    @DeleteMapping("/{slug}")
    public ResponseEntity<Void> delete(@PathVariable String slug) {
        levels.delete(slug, authenticationService.getUsername());
        return ResponseEntity.noContent().build();
    }

    /** Take a level back out of the gallery. */
    @PostMapping("/{slug}/unpublish")
    public LevelDocument unpublish(@PathVariable String slug) {
        return levels.unpublish(slug, authenticationService.getUsername());
    }
}
