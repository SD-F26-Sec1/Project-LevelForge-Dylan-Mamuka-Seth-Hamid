package edu.temple.levelforge.service;

import edu.temple.levelforge.model.User;
import edu.temple.levelforge.repo.UserRepository;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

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

    public void register(String username, String password) throws UserAlreadyExistsException {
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
