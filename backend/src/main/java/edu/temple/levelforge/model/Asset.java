package edu.temple.levelforge.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * An image a creator uploaded to use as custom art in their levels. The bytes
 * are stored in the database (not on disk) so uploads survive redeploys on
 * hosts with a temporary file system, like Render's free tier.
 *
 * <p>A level refers to an asset by its URI, {@code /api/assets/{id}}, inside
 * the level JSON's optional {@code assets} object.
 */
@Entity
@Table(name = "assets")
public class Asset {

    /** Random UUID, so asset URIs can't be guessed or enumerated. */
    @Id
    @Column(nullable = false, length = 36)
    private String id;

    /** Username of the creator who uploaded it. */
    @Column(nullable = false, length = 128)
    private String owner;

    /** Detected from the file's bytes, never taken from the client. */
    @Column(nullable = false, length = 32)
    private String contentType;

    @Column(nullable = false, columnDefinition = "bytea")
    private byte[] bytes;

    @Column(nullable = false)
    private Instant createdAt;

    protected Asset() {
        // Required by JPA.
    }

    public Asset(String id, String owner, String contentType, byte[] bytes, Instant createdAt) {
        this.id = id;
        this.owner = owner;
        this.contentType = contentType;
        this.bytes = bytes;
        this.createdAt = createdAt;
    }

    public String getId() {
        return id;
    }

    public String getOwner() {
        return owner;
    }

    public String getContentType() {
        return contentType;
    }

    public byte[] getBytes() {
        return bytes;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
