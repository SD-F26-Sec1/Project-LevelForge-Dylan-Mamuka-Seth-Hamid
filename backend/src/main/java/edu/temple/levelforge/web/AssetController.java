package edu.temple.levelforge.web;

import edu.temple.levelforge.dto.AssetInfo;
import edu.temple.levelforge.service.AssetService;
import java.io.IOException;
import java.util.concurrent.TimeUnit;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * Custom level art. Uploading needs a logged in user; anyone can download an
 * asset, since published levels that use it are public.
 */
@RestController
@RequestMapping("/api/assets")
public class AssetController {

    private final AssetService assets;

    public AssetController(AssetService assets) {
        this.assets = assets;
    }

    /** Upload one image as multipart form data in a field named "file". */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AssetInfo upload(@RequestParam("file") MultipartFile file) throws IOException {
        return AssetInfo.of(assets.store(file.getBytes(), currentUsername()));
    }

    /** The image itself. Assets never change after upload, so browsers can cache them for good. */
    @GetMapping("/{id}")
    public ResponseEntity<byte[]> download(@PathVariable String id) {
        return assets.find(id)
                .map(asset -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(asset.getContentType()))
                        .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable())
                        .header("X-Content-Type-Options", "nosniff")
                        .body(asset.getBytes()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private static String currentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return null;
        }

        return auth.getName();
    }
}
