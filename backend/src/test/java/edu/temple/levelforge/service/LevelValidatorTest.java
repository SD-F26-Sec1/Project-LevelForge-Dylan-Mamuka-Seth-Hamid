package edu.temple.levelforge.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class LevelValidatorTest {

    private final LevelValidator validator = new LevelValidator(new ObjectMapper());

    private static String level(String entities) {
        return """
                {"formatVersion":1,"tileSize":16,"spawn":{"x":1,"y":1},
                 "rows":["....","....","####"],"entities":[%s]}
                """.formatted(entities);
    }

    @Test
    void acceptsLevelWithSpawnAndGoal() {
        assertThat(validator.problems(level("{\"type\":\"goal\",\"x\":3,\"y\":1}"))).isEmpty();
    }

    @Test
    void rejectsLevelWithoutGoal() {
        assertThat(validator.problems(level("")))
                .containsExactly("Place a goal before publishing.");
    }

    @Test
    void rejectsTwoGoals() {
        String twoGoals = "{\"type\":\"goal\",\"x\":3,\"y\":1},{\"type\":\"goal\",\"x\":2,\"y\":1}";
        assertThat(validator.problems(level(twoGoals)))
                .containsExactly("A level can only have one goal.");
    }

    @Test
    void rejectsGoalOutsideTheLevel() {
        assertThat(validator.problems(level("{\"type\":\"goal\",\"x\":40,\"y\":1}")))
                .containsExactly("The goal is outside the level.");
    }

    @Test
    void rejectsInvalidJson() {
        assertThat(validator.problems("{not json")).containsExactly("The level data is not valid JSON.");
    }

    @Test
    void rejectsMissingRowsAndSpawn() {
        assertThat(validator.problems("{\"entities\":[{\"type\":\"goal\",\"x\":0,\"y\":0}]}"))
                .contains("The level has no tile rows.", "The level has no spawn point.");
    }
}
