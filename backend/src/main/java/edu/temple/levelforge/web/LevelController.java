package edu.temple.levelforge.web;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.service.LevelService;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

/**
 * Level API. Reading and saving work for guests; publishing needs a logged in
 * user (a JWT in the Authorization header).
 */
@RestController
@RequestMapping("/api/levels")
public class LevelController {

    private final LevelService levels;

    public LevelController(LevelService levels) {
        this.levels = levels;
    }

    /** List stored levels. {@code ?published=true} returns only public levels, newest first. */
    @GetMapping
    public List<LevelDocument> list(@RequestParam(defaultValue = "false") boolean published, @RequestParam(required = false) String query, @RequestParam(required = false) Integer page) {
        if (page == null) {
            page = 1;
        }

        if (query == null) {
            return levels.list(published);
        } else {
            return levels.search(query, page);
        }
    }

    /** Fetch one level by its slug. This is what a share link loads. */
    @GetMapping("/{slug}")
    public ResponseEntity<LevelDocument> get(@PathVariable String slug) {
        return levels.find(slug)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /** Create or overwrite a level. */
    @PostMapping
    public LevelDocument save(@RequestBody LevelDocument level) {
        return levels.save(level, currentUsername());
    }

    /** Make a level public so it shows in the gallery and its share link works. */
    @PostMapping("/{slug}/publish")
    public LevelDocument publish(@PathVariable String slug) {
        return levels.publish(slug, currentUsername());
    }

    /** Count one play. The frontend calls this once each time a level is opened in Play. */
    @PostMapping("/{slug}/play")
    public java.util.Map<String, Integer> play(@PathVariable String slug) {
        return java.util.Map.of("plays", levels.recordPlay(slug));
    }

    /** Take a level back out of the gallery. */
    @PostMapping("/{slug}/unpublish")
    public LevelDocument unpublish(@PathVariable String slug) {
        return levels.unpublish(slug, currentUsername());
    }

    private static String currentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return null;
        }

        return auth.getName();
    }
}
