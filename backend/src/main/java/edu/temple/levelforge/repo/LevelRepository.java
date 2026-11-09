package edu.temple.levelforge.repo;

import edu.temple.levelforge.model.LevelDocument;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LevelRepository extends JpaRepository<LevelDocument, String> {

    /** Every published level, newest first. Used by the public gallery. */
    List<LevelDocument> findByPublishedTrueOrderByPublishedAtDesc();
}
