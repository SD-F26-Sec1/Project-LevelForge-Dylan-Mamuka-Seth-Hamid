
package edu.temple.levelforge.bootstrap;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Seeds a sample level with a ground-level hazard.
 * '#' is a solid tile, '.' is empty space, and '^' is a hazard.
 */
@Component
public class SampleLevelLoader implements CommandLineRunner {

    private static final String SLUG = "sample-hazards";
    private static final String SLUG2 = "sample-hazards-2";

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

    // a simple level that has an "endpoint" in the right
    private static final String SAMPLE_LEVEL2 = """
            {
              "formatVersion": 1,
              "tileSize": 16,
              "spawn": { "x": 2, "y": 16 },
              "rows": [
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "........................................",
                "......................#########.........",
                "........................................",
                "######^^#####^^######^^^^^^^^^^^########"
              ]
            }
    """;

    private final LevelRepository levels;

    public SampleLevelLoader(LevelRepository levels) {
        this.levels = levels;
    }

    @Override
    public void run(String... args) {
        if (levels.existsById(SLUG) && levels.existsById(SLUG2)) {
            return;
        }

        levels.saveAll(
                List.of(
                        new LevelDocument(
                                SLUG,
                                "Sample Level with Ground Hazard",
                                SAMPLE_LEVEL,
                                "dev",
                                "[]"
                        ),
                        new LevelDocument(
                                SLUG2,
                                "Sample Level with More Ground Hazards And Achievable Ending",
                                SAMPLE_LEVEL2,
                                "dev2",
                                "[]"
                        )
                )
        );

        System.out.println("Seeded sample level with ground hazard into the database.");
    }
}
