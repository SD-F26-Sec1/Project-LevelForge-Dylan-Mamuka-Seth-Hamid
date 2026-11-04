
package edu.temple.levelforge.web;

import edu.temple.levelforge.dto.UserBodyDto;
import edu.temple.levelforge.model.User;
import edu.temple.levelforge.repo.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.*;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authenticationManager;

    public AuthController(UserRepository users, PasswordEncoder encoder, AuthenticationManager authenticationManager) {
        this.users = users;
        this.encoder = encoder;
        this.authenticationManager = authenticationManager;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody UserBodyDto userBodyDto) {
        if (users.findByUsername(userBodyDto.username()).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }

        users.save(new User(
                userBodyDto.username(),
                encoder.encode(userBodyDto.password())
        ));

        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody UserBodyDto user) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            user.username(),
                            user.password()
                    )
            );
        } catch (AuthenticationException exception) {
            return switch (exception) {
                case DisabledException disabledException -> ResponseEntity.status(HttpStatus.FORBIDDEN).build();
                case LockedException lockedException -> ResponseEntity.status(HttpStatus.LOCKED).build();
                case BadCredentialsException badCredentialsException ->
                        ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
                default -> ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
            };
        }

        // TODO: Generate and pass a JWT to the client
        return ResponseEntity.ok().build();
    }
}
