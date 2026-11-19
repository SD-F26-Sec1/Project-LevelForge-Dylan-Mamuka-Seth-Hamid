
package edu.temple.levelforge.repo;

import edu.temple.levelforge.model.LevelReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LevelReportRepository
        extends JpaRepository<LevelReport, Long> {

    List<LevelReport> findAllByOrderByCreatedAtDesc();
}