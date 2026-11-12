package edu.temple.levelforge.repo;

import java.util.List;

import edu.temple.levelforge.model.LevelDocument;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LevelRepository extends JpaRepository<LevelDocument, String> {
    Page<LevelDocument> findByNameContainingIgnoreCase(String name, Pageable pageable);

    /** Every published level, newest first. Used by the public gallery. */
    List<LevelDocument> findByPublishedTrueOrderByPublishedAtDesc();
}
