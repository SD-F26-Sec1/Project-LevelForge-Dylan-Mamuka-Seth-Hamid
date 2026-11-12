package edu.temple.levelforge.model;

import jakarta.persistence.*;

import java.util.List;

/**
 * A single stored level. The level geometry itself lives in {@code data} as a
 * JSON string, which keeps the storage format open and human readable and lets
 * the schema evolve without a database migration for every new entity type.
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

    @Column(nullable = false, length = 120)
    private String creator;

    @Column(nullable = false, columnDefinition = "text")
    private String ratings;

    protected LevelDocument() {
        // Required by JPA.
    }

    public LevelDocument(String slug, String name, String data, String creator, String ratings) {
        this.slug = slug;
        this.name = name;
        this.data = data;
        this.creator = creator;
        this.ratings = ratings;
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

    public String getCreator() {
        return creator;
    }

    public void setCreator(String creator) {
        this.creator = creator;
    }

    public String getRatings() {
        return ratings;
    }

    public void setRatings(String ratings) {
        this.ratings = ratings;
    }
}
