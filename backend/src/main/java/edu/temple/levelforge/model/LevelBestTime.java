package edu.temple.levelforge.model;

import jakarta.persistence.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/** One personal record per player and level. */
@Entity
@Table(name = "level_best_times", uniqueConstraints = @UniqueConstraint(columnNames = {"level_slug", "username"}))
public class LevelBestTime {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "level_slug", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private LevelDocument level;

    @Column(nullable = false, length = 128)
    private String username;

    @Column(name = "time_ms", nullable = false)
    private long timeMs;

    protected LevelBestTime() {}
    public String getUsername() { return username; }
    public long getTimeMs() { return timeMs; }
}
