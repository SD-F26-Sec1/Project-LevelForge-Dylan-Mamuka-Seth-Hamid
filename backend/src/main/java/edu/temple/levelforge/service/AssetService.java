package edu.temple.levelforge.service;

import edu.temple.levelforge.model.Asset;
import edu.temple.levelforge.repo.AssetRepository;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Stores custom level art. Only logged in creators can upload, files are
 * capped in size and count, and only real PNG, JPEG, GIF and WebP images are
 * accepted (checked from the file's first bytes, so renaming a file to .png
 * doesn't get it through). SVG is deliberately not allowed because it can
 * contain scripts.
 */
@Service
public class AssetService {

    private final AssetRepository assets;
    private final int maxBytes;
    private final int maxPerUser;
    private final Clock clock;

    @Autowired
    public AssetService(
            AssetRepository assets,
            @Value("${levelforge.assets.max-bytes:262144}") int maxBytes,
            @Value("${levelforge.assets.max-per-user:50}") int maxPerUser) {
        this(assets, maxBytes, maxPerUser, Clock.systemUTC());
    }

    AssetService(AssetRepository assets, int maxBytes, int maxPerUser, Clock clock) {
        this.assets = assets;
        this.maxBytes = maxBytes;
        this.maxPerUser = maxPerUser;
        this.clock = clock;
    }

    public Asset store(byte[] bytes, String username) {
        if (username == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Log in to upload custom art.");
        }

        if (bytes == null || bytes.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The file is empty.");
        }

        if (bytes.length > maxBytes) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "Images can be at most " + (maxBytes / 1024) + " KB.");
        }

        String contentType = detectImageType(bytes);
        if (contentType == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Only PNG, JPEG, GIF and WebP images can be uploaded.");
        }

        if (assets.countByOwner(username) >= maxPerUser) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have reached the limit of " + maxPerUser + " uploaded images.");
        }

        Asset asset = new Asset(
                UUID.randomUUID().toString(), username, contentType, bytes, Instant.now(clock));
        return assets.save(asset);
    }

    public Optional<Asset> find(String id) {
        return assets.findById(id);
    }

    /** The image type based on the file signature, or null if it isn't a supported image. */
    static String detectImageType(byte[] bytes) {
        if (startsWith(bytes, 0, new byte[] {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'})) {
            return "image/png";
        }
        if (startsWith(bytes, 0, new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF})) {
            return "image/jpeg";
        }
        if (startsWith(bytes, 0, ascii("GIF87a")) || startsWith(bytes, 0, ascii("GIF89a"))) {
            return "image/gif";
        }
        if (startsWith(bytes, 0, ascii("RIFF")) && startsWith(bytes, 8, ascii("WEBP"))) {
            return "image/webp";
        }
        return null;
    }

    private static boolean startsWith(byte[] bytes, int offset, byte[] prefix) {
        return bytes.length >= offset + prefix.length
                && Arrays.equals(bytes, offset, offset + prefix.length, prefix, 0, prefix.length);
    }

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.US_ASCII);
    }
}
