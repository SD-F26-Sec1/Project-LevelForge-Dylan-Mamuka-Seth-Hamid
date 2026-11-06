
package edu.temple.levelforge.web;

import edu.temple.levelforge.dto.UserBodyDto;
import edu.temple.levelforge.model.User;
import edu.temple.levelforge.repo.UserRepository;
import edu.temple.levelforge.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthController(UserRepository users, PasswordEncoder encoder, AuthenticationManager authenticationManager, JwtService jwtService) {
        this.users = users;
        this.encoder = encoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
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
    public ResponseEntity<String> login(@RequestBody UserBodyDto user) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            user.username(),
                            user.password()
                    )
            );

            // User is now authenticated, so we can trust it
            String jwt = jwtService.generateToken(user.username());

            return ResponseEntity.ok(jwt);
        } catch (AuthenticationException exception) {
            return switch (exception) {
                case DisabledException disabledException -> ResponseEntity.status(HttpStatus.FORBIDDEN).build();
                case LockedException lockedException -> ResponseEntity.status(HttpStatus.LOCKED).build();
                case BadCredentialsException badCredentialsException ->
                        ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
                default -> ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
            };
        }
    }

    // test API endpoint to test if authentication works as expected
    @GetMapping("/whoAmI")
    public ResponseEntity<String> whoAmI() {
        SecurityContext securityContext = SecurityContextHolder.getContext();
        Authentication authentication = securityContext.getAuthentication();

        return ResponseEntity.ok(authentication.getName());
    }
}
