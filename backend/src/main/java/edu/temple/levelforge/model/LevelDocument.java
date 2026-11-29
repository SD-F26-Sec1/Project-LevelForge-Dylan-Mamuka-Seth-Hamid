package edu.temple.levelforge.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * A single stored level. The level geometry itself lives in {@code data} as a
 * JSON string, which keeps the storage format open and human readable and lets
 * the schema evolve without a database migration for every new entity type.
 *
 * <p>{@code author}, {@code published} and {@code publishedAt} are set by the
 * server only (through the publish endpoint), so a client can read them but
 * cannot set them in a save request.
 */
@Entity
@Table(name = "levels")
public class LevelDocument {

    /** URL-safe identifier, for example "sample". */
    @Id
    @Column(nullable = false, length = 64)
    private String slug;

    @Column(nullable = false, length = 120)
    private String name;

    /** The level document as JSON text. */
    @Column(nullable = false, columnDefinition = "text")
    private String data;

    /** Ratings as a JSON array string. Defaults to "[]" so new and existing levels never store null. */
    @Column(nullable = false, columnDefinition = "text not null default '[]'")
    private String ratings = "[]";
  
    /** Username of the creator who published the level, or null if nobody has. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Column(length = 128)
    private String author;

    /** Published levels are public and can be shared with a link. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean published;

    /** When the level was last published, or null if it never was. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Instant publishedAt;

    /** How many times the level has been opened in Play. Used to rank levels by popularity. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Column(nullable = false, columnDefinition = "integer not null default 0")
    private int plays;

    /** Number of successful runs that reached the goal. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Column(nullable = false, columnDefinition = "integer not null default 0")
    private int clears;

    /** Fastest successful run in milliseconds, or null until the first clear. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Long bestTimeMs;

    protected LevelDocument() {
        // Required by JPA.
    }

    public LevelDocument(String slug, String name, String data) {
        this.slug = slug;
        this.name = name;
        this.data = data;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getData() {
        return data;
    }

    public void setData(String data) {
        this.data = data;
    }

    public String getRatings() {
        return ratings;
    }

    public void setRatings(String ratings) {
        this.ratings = ratings;
    }

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }

    public boolean isPublished() {
        return published;
    }

    public void setPublished(boolean published) {
        this.published = published;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }

    public void setPublishedAt(Instant publishedAt) {
        this.publishedAt = publishedAt;
    }

    public int getPlays() {
        return plays;
    }

    public void setPlays(int plays) {
        this.plays = plays;
    }

    public int getClears() {
        return clears;
    }

    public void setClears(int clears) {
        this.clears = clears;
    }

    public Long getBestTimeMs() {
        return bestTimeMs;
    }

    public void setBestTimeMs(Long bestTimeMs) {
        this.bestTimeMs = bestTimeMs;
    }
}
