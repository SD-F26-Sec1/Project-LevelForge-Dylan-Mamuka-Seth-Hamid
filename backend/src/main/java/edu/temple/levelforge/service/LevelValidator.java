package edu.temple.levelforge.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Checks that a level is complete enough to be shared publicly. Saving a draft
 * never runs these checks; only publishing does.
 */
@Component
public class LevelValidator {

    private final ObjectMapper mapper;

    public LevelValidator(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    /**
     * Returns every problem found in the level JSON, or an empty list if the
     * level can be published.
     */
    public List<String> problems(String data) {
        List<String> problems = new ArrayList<>();
        JsonNode level;

        try {
            level = data == null ? null : mapper.readTree(data);
        } catch (JsonProcessingException e) {
            problems.add("The level data is not valid JSON.");
            return problems;
        }

        if (level == null || !level.isObject()) {
            problems.add("The level data is empty.");
            return problems;
        }

        JsonNode rows = level.get("rows");
        int height = 0;
        int width = 0;

        if (rows == null || !rows.isArray() || rows.isEmpty()) {
            problems.add("The level has no tile rows.");
        } else {
            height = rows.size();
            for (JsonNode row : rows) {
                if (row.isTextual()) {
                    width = Math.max(width, row.asText().length());
                }
            }
        }

        JsonNode spawn = level.get("spawn");
        if (spawn == null || !spawn.path("x").isInt() || !spawn.path("y").isInt()) {
            problems.add("The level has no spawn point.");
        } else if (height > 0 && !inside(spawn, width, height)) {
            problems.add("The spawn point is outside the level.");
        }

        int goals = 0;
        for (JsonNode entity : level.path("entities")) {
            if ("goal".equals(entity.path("type").asText())) {
                goals++;
                if (height > 0 && !inside(entity, width, height)) {
                    problems.add("The goal is outside the level.");
                }
            }
        }

        if (goals == 0) {
            problems.add("Place a goal before publishing.");
        } else if (goals > 1) {
            problems.add("A level can only have one goal.");
        }

        return problems;
    }

    private static boolean inside(JsonNode point, int width, int height) {
        int x = point.path("x").asInt(-1);
        int y = point.path("y").asInt(-1);
        return x >= 0 && y >= 0 && x < width && y < height;
    }
}
