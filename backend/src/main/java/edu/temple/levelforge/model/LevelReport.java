
package edu.temple.levelforge.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "level_reports")
public class LevelReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 64)
    private String levelSlug;

    @Column(nullable = false, length = 120)
    private String levelName;

    @Column(nullable = false, length = 128)
    private String reporter;

    @Column(nullable = false, length = 1000)
    private String reason;

    @Column(nullable = false, length = 24)
    private String status = "OPEN";

    @Column(nullable = false)
    private Instant createdAt;

    @Column(length = 128)
    private String reviewedBy;

    private Instant reviewedAt;

    @Column(length = 1000)
    private String moderatorNote;

    protected LevelReport() {}

    public LevelReport(
            String levelSlug,
            String levelName,
            String reporter,
            String reason,
            Instant createdAt
    ) {
        this.levelSlug = levelSlug;
        this.levelName = levelName;
        this.reporter = reporter;
        this.reason = reason;
        this.createdAt = createdAt;
        this.status = "OPEN";
    }

    public Long getId() {
        return id;
    }

    public String getLevelSlug() {
        return levelSlug;
    }

    public String getLevelName() {
        return levelName;
    }

    public String getReporter() {
        return reporter;
    }

    public String getReason() {
        return reason;
    }

    public String getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public String getReviewedBy() {
        return reviewedBy;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public String getModeratorNote() {
        return moderatorNote;
    }

    public void review(
            String status,
            String moderator,
            String note,
            Instant at
    ) {
        this.status = status;
        this.reviewedBy = moderator;
        this.reviewedAt = at;
        this.moderatorNote = note;
    }
}