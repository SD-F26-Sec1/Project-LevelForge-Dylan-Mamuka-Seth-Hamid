package edu.temple.levelforge.web;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelRepository;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Minimal level API. Two endpoints are enough to prove that the game client,
 * the HTTP layer and the database all talk to each other.
 */
@RestController
@RequestMapping("/api/levels")
public class LevelController {

    private final LevelRepository levels;

    public LevelController(LevelRepository levels) {
        this.levels = levels;
    }

    /** List every stored level. */
    @GetMapping
    public List<LevelDocument> list(@RequestParam(required = false) String query, @RequestParam(required = false) Integer page) {
        if (page == null) {
            page = 1;
        }

        if (query == null) {
            return levels.findAll();
        } else {
            return levels.findByNameContainingIgnoreCase(
                    query,
                    PageRequest.of(page - 1, 20)
            ).getContent();
        }
    }

    /** Fetch one level by its slug. */
    @GetMapping("/{slug}")
    public ResponseEntity<LevelDocument> get(@PathVariable String slug) {
        return levels.findById(slug)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /** Create or overwrite a level. */
    @PostMapping
    public LevelDocument save(@RequestBody LevelDocument level) {
        return levels.save(level);
    }
}
