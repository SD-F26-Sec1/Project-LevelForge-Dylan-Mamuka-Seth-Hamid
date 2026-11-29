package edu.temple.levelforge.service;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelBestTimeRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LeaderboardService {
    public record Entry(String username, long timeMs) {}

    private final LevelService levels;
    private final LevelBestTimeRepository records;

    public LeaderboardService(LevelService levels, LevelBestTimeRepository records) {
        this.levels = levels;
        this.records = records;
    }

    @Transactional
    public LevelDocument recordClear(String slug, long timeMs, String username) {
        LevelDocument level = levels.recordClear(slug, timeMs);
        if (level.isPublished() && username != null) {
            records.recordBest(slug, username, timeMs);
        }
        return level;
    }

    @Transactional(readOnly = true)
    public List<Entry> topTen(String slug) {
        if (levels.find(slug).filter(LevelDocument::isPublished).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Published level not found.");
        }
        return records.findTop10ByLevel_SlugOrderByTimeMsAscUsernameAsc(slug).stream()
                .map(record -> new Entry(record.getUsername(), record.getTimeMs())).toList();
    }
}
