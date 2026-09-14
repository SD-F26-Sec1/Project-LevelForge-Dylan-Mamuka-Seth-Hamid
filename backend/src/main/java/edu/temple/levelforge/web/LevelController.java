package edu.temple.levelforge.web;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelRepository;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
    public List<LevelDocument> list() {
        return levels.findAll();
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
