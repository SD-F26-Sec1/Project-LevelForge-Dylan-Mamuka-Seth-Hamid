package edu.temple.levelforge.dto;

import edu.temple.levelforge.model.Asset;

/**
 * What the upload endpoint returns. {@code uri} is the value the editor puts in
 * the level JSON's {@code assets} object.
 */
public record AssetInfo(String id, String uri, String contentType, int size) {

    public static final String URI_PREFIX = "/api/assets/";

    public static AssetInfo of(Asset asset) {
        return new AssetInfo(
                asset.getId(),
                URI_PREFIX + asset.getId(),
                asset.getContentType(),
                asset.getBytes().length);
    }
}
