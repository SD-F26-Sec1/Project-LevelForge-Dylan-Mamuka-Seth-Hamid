package edu.temple.levelforge.bootstrap;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Seeds one sample level on startup so that a fresh clone has something to
 * serve and the frontend has something to render. The level format is a small
 * JSON document: a tile size, a spawn point in tile coordinates, and a list of
 * rows where '#' is a solid tile and '.' is empty space.
 */
@Component
public class SampleLevelLoader implements CommandLineRunner {

    private static final String SLUG = "sample";

    private static final String SAMPLE_LEVEL = """
            {
              "formatVersion": 1,
              "tileSize": 16,
              "spawn": { "x": 2, "y": 16 },
              "rows": [
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                ".............................######.....",
                "........................................",
                "..................#####.................",
                "........................................",
                "........###.............................",
                "........................................",
                "..............####......................",
                "........................................",
                "....####..................######........",
                "........................................",
                ".....................###................",
                "........................................",
                "..########..............................",
                "........................................",
                "........................................",
                "########################################"
              ]
            }
            """;

    private final LevelRepository levels;

    public SampleLevelLoader(LevelRepository levels) {
        this.levels = levels;
    }

    @Override
    public void run(String... args) {
        if (levels.existsById(SLUG)) {
            return;
        }
        levels.save(new LevelDocument(SLUG, "Sample Level", SAMPLE_LEVEL));
        System.out.println("Seeded sample level into the database.");
    }
}
