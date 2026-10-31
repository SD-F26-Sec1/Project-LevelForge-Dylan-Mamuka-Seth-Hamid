package edu.temple.levelforge.web;

import edu.temple.levelforge.dto.UserBodyDto;
import edu.temple.levelforge.repo.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;

    public AuthController(UserRepository users) {
        this.users = users;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody UserBodyDto user) {
        // TODO: implement registration logic
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).build();
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody UserBodyDto user) {
        // TODO: implement login logic
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).build();
    }
}
