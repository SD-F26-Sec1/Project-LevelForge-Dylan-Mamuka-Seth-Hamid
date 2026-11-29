package edu.temple.levelforge.service;

import edu.temple.levelforge.model.LevelBestTime;
import edu.temple.levelforge.model.LevelDocument;
import edu.temple.levelforge.repo.LevelBestTimeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Optional;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class LeaderboardServiceTest {
    private final LevelService levels = mock(LevelService.class);
    private final LevelBestTimeRepository records = mock(LevelBestTimeRepository.class);
    private final LeaderboardService service = new LeaderboardService(levels, records);

    @Test void signedInClearRecordsPersonalBest() {
        LevelDocument level = mock(LevelDocument.class);
        when(level.isPublished()).thenReturn(true);
        when(levels.recordClear("sample", 1200)).thenReturn(level);
        assertThat(service.recordClear("sample", 1200, "player")).isSameAs(level);
        verify(records).recordBest("sample", "player", 1200);
    }

    @Test void guestClearDoesNotRank() {
        LevelDocument level = mock(LevelDocument.class);
        when(level.isPublished()).thenReturn(true);
        when(levels.recordClear("sample", 1200)).thenReturn(level);
        service.recordClear("sample", 1200, null);
        verifyNoInteractions(records);
    }

    @Test void draftClearDoesNotRank() {
        when(levels.recordClear("sample", 1200)).thenReturn(mock(LevelDocument.class));
        service.recordClear("sample", 1200, "player");
        verifyNoInteractions(records);
    }

    @Test void unpublishedLeaderboardIsHidden() {
        when(levels.find("sample")).thenReturn(Optional.of(mock(LevelDocument.class)));
        assertThatThrownBy(() -> service.topTen("sample")).isInstanceOf(ResponseStatusException.class);
        verifyNoInteractions(records);
    }

    @Test void publicLeaderboardReturnsPlayerAndTime() {
        LevelDocument level = mock(LevelDocument.class);
        when(level.isPublished()).thenReturn(true);
        when(levels.find("sample")).thenReturn(Optional.of(level));
        LevelBestTime record = mock(LevelBestTime.class);
        when(record.getUsername()).thenReturn("player");
        when(record.getTimeMs()).thenReturn(1200L);
        when(records.findTop10ByLevel_SlugOrderByTimeMsAscUsernameAsc("sample")).thenReturn(List.of(record));
        assertThat(service.topTen("sample")).containsExactly(new LeaderboardService.Entry("player", 1200));
    }
}
