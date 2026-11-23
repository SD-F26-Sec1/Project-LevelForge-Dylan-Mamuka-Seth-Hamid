package edu.temple.levelforge.service;

import edu.temple.levelforge.model.User;
import edu.temple.levelforge.repo.UserRepository;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

@Service
public class AuthenticationService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public static class UserAlreadyExistsException extends Exception {
        UserAlreadyExistsException(String message) {
            super(message);
        }
    }

    public AuthenticationService(UserRepository users, PasswordEncoder encoder, AuthenticationManager authenticationManager, JwtService jwtService) {
        this.users = users;
        this.encoder = encoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    /**
     * Sign-up rules, matching frontend/src/accountRules.ts. Checked here too so
     * the API can't be used to make blank or unusable accounts.
     */
    static final Pattern USERNAME_PATTERN = Pattern.compile("[A-Za-z0-9_-]{3,32}");
    static final int MIN_PASSWORD_LENGTH = 6;
    /** BCrypt only uses the first 72 bytes of a password. */
    static final int MAX_PASSWORD_BYTES = 72;

    public void register(String username, String password) throws UserAlreadyExistsException {
        if (username == null || !USERNAME_PATTERN.matcher(username).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Usernames need 3 to 32 characters: letters, numbers, _ or -.");
        }
        if (password == null || password.length() < MIN_PASSWORD_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Passwords need at least " + MIN_PASSWORD_LENGTH + " characters.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "That password is too long. Use 72 characters or fewer.");
        }

        if (users.findByUsername(username).isPresent()) {
            throw new UserAlreadyExistsException(username + " already exists");
        }

        users.save(new User(
                username,
                encoder.encode(password)
        ));
    }

    /**
     * Returns a valid JWT. Throws an error if the username or password does not match the database.
     * @param username The user's name.
     * @param password The hash of the user's password.
     * @return A JWT.
     * @throws AuthenticationException Thrown when an authentication error occurs
     */
    public String authenticate(String username, String password) throws AuthenticationException {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        username,
                        password
                )
        );

        // User is now authenticated, so we can trust it
        return jwtService.generateToken(username);
    }

    public String getUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return null;
        }

        return auth.getName();
    }
}
