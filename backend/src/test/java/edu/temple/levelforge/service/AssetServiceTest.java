package edu.temple.levelforge.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import edu.temple.levelforge.dto.AssetInfo;
import edu.temple.levelforge.model.Asset;
import edu.temple.levelforge.repo.AssetRepository;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Arrays;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class AssetServiceTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 0, 0, 0, 13};
    private static final Instant NOW = Instant.parse("2026-11-16T12:00:00Z");
    private static final int MAX_BYTES = 64;
    private static final int MAX_PER_USER = 3;

    private AssetRepository repo;
    private AssetService service;

    @BeforeEach
    void setUp() {
        repo = mock(AssetRepository.class);
        when(repo.save(any())).thenAnswer(call -> call.getArgument(0));
        service = new AssetService(repo, MAX_BYTES, MAX_PER_USER, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private void assertStatus(Runnable action, HttpStatus status) {
        assertThatThrownBy(action::run)
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(e -> assertThat(((ResponseStatusException) e).getStatusCode()).isEqualTo(status));
        verify(repo, never()).save(any());
    }

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.US_ASCII);
    }

    @Test
    void storesPngForLoggedInUser() {
        Asset asset = service.store(PNG, "dylan");

        assertThat(asset.getOwner()).isEqualTo("dylan");
        assertThat(asset.getContentType()).isEqualTo("image/png");
        assertThat(asset.getBytes()).isEqualTo(PNG);
        assertThat(asset.getCreatedAt()).isEqualTo(NOW);
        assertThat(asset.getId()).hasSize(36);
        assertThat(AssetInfo.of(asset).uri()).isEqualTo("/api/assets/" + asset.getId());
    }

    @Test
    void everyUploadGetsItsOwnId() {
        assertThat(service.store(PNG, "dylan").getId()).isNotEqualTo(service.store(PNG, "dylan").getId());
    }

    @Test
    void guestsCannotUpload() {
        assertStatus(() -> service.store(PNG, null), HttpStatus.UNAUTHORIZED);
    }

    @Test
    void rejectsEmptyFile() {
        assertStatus(() -> service.store(new byte[0], "dylan"), HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsFilesOverTheSizeLimit() {
        byte[] big = Arrays.copyOf(PNG, MAX_BYTES + 1);
        assertStatus(() -> service.store(big, "dylan"), HttpStatus.PAYLOAD_TOO_LARGE);
    }

    @Test
    void acceptsFileExactlyAtTheSizeLimit() {
        assertThat(service.store(Arrays.copyOf(PNG, MAX_BYTES), "dylan").getContentType()).isEqualTo("image/png");
    }

    @Test
    void rejectsFilesThatAreNotImages() {
        byte[] svg = ascii("<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>".substring(0, 40));
        assertStatus(() -> service.store(svg, "dylan"), HttpStatus.UNSUPPORTED_MEDIA_TYPE);
        assertStatus(() -> service.store(ascii("just some text"), "dylan"), HttpStatus.UNSUPPORTED_MEDIA_TYPE);
    }

    @Test
    void rejectsUploadsPastThePerUserLimit() {
        when(repo.countByOwner("dylan")).thenReturn((long) MAX_PER_USER);
        assertStatus(() -> service.store(PNG, "dylan"), HttpStatus.CONFLICT);
    }

    @Test
    void detectsEachSupportedImageType() {
        assertThat(AssetService.detectImageType(PNG)).isEqualTo("image/png");
        assertThat(AssetService.detectImageType(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0}))
                .isEqualTo("image/jpeg");
        assertThat(AssetService.detectImageType(ascii("GIF89a....."))).isEqualTo("image/gif");
        assertThat(AssetService.detectImageType(ascii("GIF87a....."))).isEqualTo("image/gif");
        assertThat(AssetService.detectImageType(ascii("RIFF\0\0\0\0WEBPVP8 "))).isEqualTo("image/webp");
    }

    @Test
    void doesNotDetectTruncatedOrLookalikeFiles() {
        assertThat(AssetService.detectImageType(new byte[] {(byte) 0x89, 'P', 'N'})).isNull();
        assertThat(AssetService.detectImageType(ascii("RIFF\0\0\0\0WAVEfmt "))).isNull();
        assertThat(AssetService.detectImageType(new byte[0])).isNull();
    }
}
