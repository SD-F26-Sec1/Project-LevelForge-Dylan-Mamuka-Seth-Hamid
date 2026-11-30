package edu.temple.levelforge.repo;

import edu.temple.levelforge.model.LevelBestTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LevelBestTimeRepository extends JpaRepository<LevelBestTime, Long> {
    List<LevelBestTime> findTop10ByLevel_SlugOrderByTimeMsAscUsernameAsc(String slug);

    /** PostgreSQL upsert preserves the faster record even during concurrent requests. */
    @Modifying
    @Query(value = """
            insert into level_best_times (level_slug, username, time_ms)
            values (:slug, :username, :timeMs)
            on conflict (level_slug, username) do update
            set time_ms = least(level_best_times.time_ms, excluded.time_ms)
            """, nativeQuery = true)
    void recordBest(@Param("slug") String slug, @Param("username") String username,
                    @Param("timeMs") long timeMs);
}
