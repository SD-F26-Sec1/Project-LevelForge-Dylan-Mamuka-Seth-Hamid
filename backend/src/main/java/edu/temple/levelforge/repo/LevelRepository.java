package edu.temple.levelforge.repo;

import java.util.List;

import edu.temple.levelforge.model.LevelDocument;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface LevelRepository extends JpaRepository<LevelDocument, String> {
    /** Published levels whose name contains the text, ignoring case. Used by the search API. */
    Page<LevelDocument> findByPublishedTrueAndNameContainingIgnoreCase(String name, Pageable pageable);

    /** Every published level, newest first. Used by the public gallery. */
    List<LevelDocument> findByPublishedTrueOrderByPublishedAtDesc();

    /** Adds one play in a single UPDATE, so two players opening a level at once both count. Returns rows changed. */
    @Modifying
    @Transactional
    @Query("update LevelDocument l set l.plays = l.plays + 1 where l.slug = :slug")
    int incrementPlays(@Param("slug") String slug);
}
