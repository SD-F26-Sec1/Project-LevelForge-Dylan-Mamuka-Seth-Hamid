
package edu.temple.levelforge.web;

import edu.temple.levelforge.dto.UserBodyDto;
import edu.temple.levelforge.service.AuthenticationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.*;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationService authenticationService;

    public AuthController(AuthenticationService authenticationService) {
        this.authenticationService = authenticationService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody UserBodyDto userBodyDto) {
        try {
            authenticationService.register(
                    userBodyDto.username(),
                    userBodyDto.password()
            );

            return ResponseEntity.status(HttpStatus.CREATED).build();
        } catch (AuthenticationService.UserAlreadyExistsException exception) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }
    }

    @PostMapping("/login")
    public ResponseEntity<String> login(@RequestBody UserBodyDto user) {
        try {
            return ResponseEntity.ok(
                    authenticationService.authenticate(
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
    }

    // test API endpoint to test if authentication works as expected
    @GetMapping("/whoAmI")
    public ResponseEntity<String> whoAmI() {
        return ResponseEntity.ok(authenticationService.getUsername());
    }
}
