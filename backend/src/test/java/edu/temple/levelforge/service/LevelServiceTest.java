package edu.temple.levelforge.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class LevelServiceTest {

    private static final String PLAYABLE = """
            {"formatVersion":1,"tileSize":16,"spawn":{"x":0,"y":0},
             "rows":["...","###"],"entities":[{"type":"goal","x":2,"y":0}]}
            """;
    private static final String NO_GOAL = """
            {"formatVersion":1,"tileSize":16,"spawn":{"x":0,"y":0},"rows":["...","###"]}
            """;
    private static final Instant NOW = Instant.parse("2026-11-09T12:00:00Z");

    private final Map<String, LevelDocument> store = new HashMap<>();
    private LevelService service;

    @BeforeEach
    void setUp() {
        LevelRepository repo = mock(LevelRepository.class);
        when(repo.findById(any())).thenAnswer(call -> Optional.ofNullable(store.get(call.<String>getArgument(0))));
        when(repo.findAll()).thenAnswer(call -> new ArrayList<>(store.values()));
        when(repo.incrementPlays(any())).thenAnswer(call -> {
            LevelDocument level = store.get(call.<String>getArgument(0));
            if (level == null) return 0;
            level.setPlays(level.getPlays() + 1);
            return 1;
        });
        when(repo.recordClear(any(), anyLong())).thenAnswer(call -> {
            LevelDocument level = store.get(call.<String>getArgument(0));
            if (level == null) return 0;
            long timeMs = call.getArgument(1);
            level.setClears(level.getClears() + 1);
            if (level.getBestTimeMs() == null || timeMs < level.getBestTimeMs()) {
                level.setBestTimeMs(timeMs);
            }
            return 1;
        });
        doAnswer(call -> {
            LevelDocument level = call.getArgument(0);
            store.remove(level.getSlug());
            return null;
        }).when(repo).delete(any(LevelDocument.class));
        when(repo.save(any())).thenAnswer(call -> {
            LevelDocument level = call.getArgument(0);
            store.put(level.getSlug(), level);
            return level;
        });

        service = new LevelService(
                repo,
                new LevelValidator(new ObjectMapper()),
                Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private void assertStatus(Runnable action, HttpStatus status) {
        assertThatThrownBy(action::run)
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(e -> assertThat(((ResponseStatusException) e).getStatusCode()).isEqualTo(status));
    }

    @Test
    void publishMarksLevelPublicAndSetsAuthor() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), null);

        LevelDocument published = service.publish("castle", "dylan");

        assertThat(published.isPublished()).isTrue();
        assertThat(published.getAuthor()).isEqualTo("dylan");
        assertThat(published.getPublishedAt()).isEqualTo(NOW);
    }

    @Test
    void publishRequiresLogin() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), null);
        assertStatus(() -> service.publish("castle", null), HttpStatus.UNAUTHORIZED);
    }

    @Test
    void publishRejectsLevelWithoutGoal() {
        service.save(new LevelDocument("castle", "Castle", NO_GOAL), null);
        assertStatus(() -> service.publish("castle", "dylan"), HttpStatus.UNPROCESSABLE_ENTITY);
        assertThat(store.get("castle").isPublished()).isFalse();
    }

    @Test
    void publishMissingLevelIsNotFound() {
        assertStatus(() -> service.publish("nope", "dylan"), HttpStatus.NOT_FOUND);
    }

    @Test
    void onlyAuthorCanPublishOrUnpublish() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");

        assertStatus(() -> service.publish("castle", "seth"), HttpStatus.FORBIDDEN);

        service.publish("castle", "dylan");
        assertStatus(() -> service.unpublish("castle", "seth"), HttpStatus.FORBIDDEN);
        assertThat(service.unpublish("castle", "dylan").isPublished()).isFalse();
    }

    @Test
    void savingAgainKeepsPublishInfo() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), null);
        service.publish("castle", "dylan");

        LevelDocument saved = service.save(new LevelDocument("castle", "Castle v2", PLAYABLE), "dylan");

        assertThat(saved.isPublished()).isTrue();
        assertThat(saved.getAuthor()).isEqualTo("dylan");
        assertThat(saved.getName()).isEqualTo("Castle v2");
    }

    @Test
    void othersCannotOverwriteAPublishedLevel() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), null);
        service.publish("castle", "dylan");

        assertStatus(() -> service.save(new LevelDocument("castle", "Mine now", NO_GOAL), null), HttpStatus.FORBIDDEN);
        assertStatus(() -> service.save(new LevelDocument("castle", "Mine now", NO_GOAL), "seth"), HttpStatus.FORBIDDEN);
        assertThat(store.get("castle").getName()).isEqualTo("Castle");
    }

    @Test
    void recordPlayCountsEachPlay() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");

        assertThat(service.recordPlay("castle")).isEqualTo(1);
        assertThat(service.recordPlay("castle")).isEqualTo(2);
    }

    @Test
    void recordPlayOnMissingLevelIsNotFound() {
        assertStatus(() -> service.recordPlay("nope"), HttpStatus.NOT_FOUND);
    }


    @Test
    void recordClearCountsSuccessfulRunsAndKeepsBestTime() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");

        service.recordClear("castle", 42000);
        LevelDocument updated = service.recordClear("castle", 37000);

        assertThat(updated.getClears()).isEqualTo(2);
        assertThat(updated.getBestTimeMs()).isEqualTo(37000L);
    }

    @Test
    void recordClearRejectsInvalidTimesAndMissingLevels() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");
        assertStatus(() -> service.recordClear("castle", -1), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.recordClear("castle", 86_400_001), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.recordClear("missing", 1000), HttpStatus.NOT_FOUND);
    }

    @Test
    void onlyTheCreatorCanDeleteALevel() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");

        assertStatus(() -> service.delete("castle", "seth"), HttpStatus.FORBIDDEN);
        assertThat(service.find("castle")).isPresent();

        service.delete("castle", "dylan");
        assertThat(service.find("castle")).isEmpty();
    }

    @Test
    void deletingRequiresLoginAndExistingLevel() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");
        assertStatus(() -> service.delete("castle", null), HttpStatus.UNAUTHORIZED);
        assertStatus(() -> service.delete("missing", "dylan"), HttpStatus.NOT_FOUND);
    }

    @Test
    void savingAgainKeepsThePlayCount() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");
        service.recordPlay("castle");
        service.save(new LevelDocument("castle", "Castle v2", PLAYABLE), "dylan");

        assertThat(service.find("castle").orElseThrow().getPlays()).isEqualTo(1);
    }

    @Test
    void othersCannotOverwriteAnUnpublishedDraft() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");

        assertStatus(() -> service.save(new LevelDocument("castle", "Mine now", NO_GOAL), "seth"), HttpStatus.FORBIDDEN);
        assertStatus(() -> service.save(new LevelDocument("castle", "Mine now", NO_GOAL), null), HttpStatus.FORBIDDEN);
        assertThat(store.get("castle").getName()).isEqualTo("Castle");
    }

    @Test
    void savingOverAGuestLevelWhileLoggedInClaimsIt() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), null);

        LevelDocument saved = service.save(new LevelDocument("castle", "Castle v2", PLAYABLE), "dylan");

        assertThat(saved.getAuthor()).isEqualTo("dylan");
        assertThat(saved.getName()).isEqualTo("Castle v2");
    }

    @Test
    void anUnpublishedLevelIsOnlyVisibleToItsAuthorAndModerators() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");

        assertThat(service.findVisible("castle", "dylan", false)).isPresent();
        assertThat(service.findVisible("castle", "seth", false)).isEmpty();
        assertThat(service.findVisible("castle", null, false)).isEmpty();
        assertThat(service.findVisible("castle", "hamid", true)).isPresent();
    }

    @Test
    void publishedAndGuestLevelsAreVisibleToEveryone() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");
        service.publish("castle", "dylan");
        service.save(new LevelDocument("guest", "Guest level", PLAYABLE), null);

        assertThat(service.findVisible("castle", null, false)).isPresent();
        assertThat(service.findVisible("guest", "seth", false)).isPresent();
        assertThat(service.findVisible("nope", "dylan", false)).isEmpty();
    }

    @Test
    void levelListHidesOtherCreatorsDrafts() {
        service.save(new LevelDocument("public", "Public", PLAYABLE), "dylan");
        service.publish("public", "dylan");
        service.save(new LevelDocument("dylans-draft", "Dylan's draft", PLAYABLE), "dylan");
        service.save(new LevelDocument("seths-draft", "Seth's draft", PLAYABLE), "seth");
        service.save(new LevelDocument("guest", "Guest level", PLAYABLE), null);

        assertThat(service.list(false, null, false)).extracting(LevelDocument::getSlug)
                .containsExactlyInAnyOrder("public", "guest");
        assertThat(service.list(false, "dylan", false)).extracting(LevelDocument::getSlug)
                .containsExactlyInAnyOrder("public", "guest", "dylans-draft");
        assertThat(service.list(false, "hamid", true)).extracting(LevelDocument::getSlug)
                .containsExactlyInAnyOrder("public", "guest", "dylans-draft", "seths-draft");
    }

    @Test
    void levelListHidesALevelAModeratorTookDown() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");
        service.publish("castle", "dylan");
        service.unpublish("castle", "dylan");

        assertThat(service.list(false, "seth", false)).isEmpty();
        assertThat(service.list(false, "dylan", false)).extracting(LevelDocument::getSlug).containsExactly("castle");
    }

    @Test
    void unpublishingHidesTheLevelFromOtherPlayers() {
        service.save(new LevelDocument("castle", "Castle", PLAYABLE), "dylan");
        service.publish("castle", "dylan");
        service.unpublish("castle", "dylan");

        assertThat(service.findVisible("castle", "seth", false)).isEmpty();
        assertThat(service.findVisible("castle", "dylan", false)).isPresent();
    }
}
