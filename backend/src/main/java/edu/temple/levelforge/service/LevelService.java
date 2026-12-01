package edu.temple.levelforge.service;

import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Level storage and publishing rules. The controller passes the logged in
 * username (or null for a guest) and this class decides what is allowed.
 */
@Service
public class LevelService {

    private final LevelRepository levels;
    private final LevelValidator validator;
    private final Clock clock;

    @Autowired
    public LevelService(LevelRepository levels, LevelValidator validator) {
        this(levels, validator, Clock.systemUTC());
    }

    LevelService(LevelRepository levels, LevelValidator validator, Clock clock) {
        this.levels = levels;
        this.validator = validator;
        this.clock = clock;
    }

    /**
     * Lists levels. With {@code publishedOnly} it returns the public gallery.
     * Otherwise it returns every level this user may open (see
     * {@link #findVisible}): published and guest levels, the user's own
     * drafts, and everything for a moderator. Other creators' drafts and
     * levels a moderator took down are never listed.
     */
    public List<LevelDocument> list(boolean publishedOnly, String username, boolean moderator) {
        if (publishedOnly) {
            return levels.findByPublishedTrueOrderByPublishedAtDesc();
        }
        return levels.findAll().stream()
                .filter(level -> isVisible(level, username, moderator))
                .toList();
    }

    public Optional<LevelDocument> find(String slug) {
        return levels.findById(slug);
    }

    /**
     * Finds a level the given user may open. Published levels and levels saved
     * without an account are open to everyone; an unpublished level that has an
     * author (a draft, or a level a moderator took down) is only shown to its
     * author and to moderators, so unpublishing really stops its share link.
     */
    public Optional<LevelDocument> findVisible(String slug, String username, boolean moderator) {
        return levels.findById(slug).filter(level -> isVisible(level, username, moderator));
    }

    private static boolean isVisible(LevelDocument level, String username, boolean moderator) {
        return level.isPublished()
                || level.getAuthor() == null
                || moderator
                || isAuthor(level, username);
    }

    /** Name search over published levels only, 20 per page. */
    public List<LevelDocument> search(String query, int page) {
        return levels.findByPublishedTrueAndNameContainingIgnoreCase(
                query,
                PageRequest.of(Math.max(page, 1) - 1, 20)
        ).getContent();
    }

    /**
     * Creates or overwrites a level. Publishing info is kept when a level is
     * saved again. A level that has an author, published or not, can only be
     * changed by that author, so nobody can replace someone else's work. A
     * level saved without an account can be overwritten, and a logged in user
     * who saves over it becomes its author.
     */
    public LevelDocument save(LevelDocument incoming, String username) {
        if (incoming.getSlug() == null || incoming.getSlug().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A level needs a slug.");
        }

        Optional<LevelDocument> existing = levels.findById(incoming.getSlug());

        if (existing.isPresent()) {
            LevelDocument current = existing.get();

            if (current.getAuthor() != null && !isAuthor(current, username)) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Another creator already has a level with this name. Save it under a different name.");
            }

            if (current.getAuthor() == null && username != null) {
                current.setAuthor(username);
            }
            current.setName(incoming.getName());
            current.setData(incoming.getData());
            return levels.save(current);
        }

        LevelDocument created = new LevelDocument(
                incoming.getSlug(), incoming.getName(), incoming.getData());
        created.setAuthor(username);
        return levels.save(created);
    }

    /** Counts one play of a level. Returns the new play count. */
    public int recordPlay(String slug) {
        if (levels.incrementPlays(slug) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Level not found.");
        }
        return levels.findById(slug).map(LevelDocument::getPlays).orElse(0);
    }

    /** Records one successful run and updates the best completion time. */
    public LevelDocument recordClear(String slug, long timeMs) {
        if (timeMs < 0 || timeMs > 86_400_000L) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Completion time is invalid.");
        }
        if (levels.recordClear(slug, timeMs) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Level not found.");
        }
        return levels.findById(slug).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Level not found."));
    }

    /** Deletes a level only when the signed-in user is its creator. */
    public void delete(String slug, String username) {
        if (username == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Log in to delete your levels.");
        }
        LevelDocument level = levels.findById(slug).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Level not found."));
        if (!isAuthor(level, username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the level's creator can delete it.");
        }
        levels.delete(level);
    }

    /** Makes a level public. The first logged in user to publish an unowned level becomes its author. */
    public LevelDocument publish(String slug, String username) {
        LevelDocument level = requireOwned(slug, username);

        List<String> problems = validator.problems(level.getData());
        if (!problems.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, String.join(" ", problems));
        }

        level.setAuthor(username);
        level.setPublished(true);
        level.setPublishedAt(Instant.now(clock));
        return levels.save(level);
    }

    /** Takes a level out of the public gallery. Its share link stops working for other players. */
    public LevelDocument unpublish(String slug, String username) {
        LevelDocument level = requireOwned(slug, username);
        level.setPublished(false);
        return levels.save(level);
    }

    private LevelDocument requireOwned(String slug, String username) {
        if (username == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Log in to publish levels.");
        }

        LevelDocument level = levels.findById(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Level not found."));

        if (level.getAuthor() != null && !level.getAuthor().equals(username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the level's author can do that.");
        }

        return level;
    }

    private static boolean isAuthor(LevelDocument level, String username) {
        return username != null && username.equals(level.getAuthor());
    }
}
