
package edu.temple.levelforge.bootstrap;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Seeds a sample level with a ground-level hazard.
 * '#' is a solid tile, '.' is empty space, and '^' is a hazard.
 */
@Component
public class SampleLevelLoader implements CommandLineRunner {

    private static final String SLUG = "sample-hazards";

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
                "........................................",
                "........................................",
                "........................................",
                "..########..............................",
                "........................................",
                "........................................",
                "#####################^##################"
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

        levels.save(
            new LevelDocument(
                SLUG,
                "Sample Level with Ground Hazard",
                SAMPLE_LEVEL
            )
        );

        System.out.println("Seeded sample level with ground hazard into the database.");
    }
}
