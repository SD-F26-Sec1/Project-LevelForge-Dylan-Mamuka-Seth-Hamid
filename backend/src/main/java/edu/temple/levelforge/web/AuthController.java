package edu.temple.levelforge.web;

import edu.temple.levelforge.dto.UserBodyDto;
import edu.temple.levelforge.model.User;
import edu.temple.levelforge.repo.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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

    public AuthController(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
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
        // TODO: implement login logic
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).build();
    }
}
