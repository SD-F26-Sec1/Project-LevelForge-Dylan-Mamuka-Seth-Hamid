package edu.temple.levelforge.dto;

/**
 * The "user" request body for all endpoints
 * @param username
 * @param password
 */
public record UserBodyDto(
        String username,
        String password
) {}
