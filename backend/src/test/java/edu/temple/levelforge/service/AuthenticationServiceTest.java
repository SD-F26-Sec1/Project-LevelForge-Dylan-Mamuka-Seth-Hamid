package edu.temple.levelforge.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import edu.temple.levelforge.model.User;
import edu.temple.levelforge.repo.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

/** Sign-up rules. They match frontend/src/accountRules.ts. */
class AuthenticationServiceTest {

    private UserRepository users;
    private AuthenticationService service;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        when(users.findByUsername(anyString())).thenReturn(Optional.empty());
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(encoder.encode(anyString())).thenReturn("hashed");
        service = new AuthenticationService(
                users, encoder, mock(AuthenticationManager.class), mock(JwtService.class));
    }

    private void assertBadRequest(String username, String password) {
        assertThatThrownBy(() -> service.register(username, password))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(e -> org.assertj.core.api.Assertions
                        .assertThat(((ResponseStatusException) e).getStatusCode())
                        .isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void registersAValidAccount() {
        assertThatCode(() -> service.register("dylan_l-2", "hunter22")).doesNotThrowAnyException();
        verify(users).save(any(User.class));
    }

    @Test
    void rejectsBlankShortLongOrOddUsernames() {
        assertBadRequest(null, "hunter22");
        assertBadRequest("", "hunter22");
        assertBadRequest("ab", "hunter22");
        assertBadRequest("a".repeat(33), "hunter22");
        assertBadRequest("dylan lanza", "hunter22");
        assertBadRequest("<script>", "hunter22");
        verify(users, never()).save(any(User.class));
    }

    @Test
    void rejectsPasswordsThatAreTooShortOrTooLong() {
        assertBadRequest("dylan", null);
        assertBadRequest("dylan", "12345");
        assertBadRequest("dylan", "x".repeat(73));
        assertThatCode(() -> service.register("dylan", "x".repeat(72))).doesNotThrowAnyException();
    }

    @Test
    void takenUsernameIsStillAConflict() {
        when(users.findByUsername("dylan")).thenReturn(Optional.of(new User("dylan", "hash")));
        assertThatThrownBy(() -> service.register("dylan", "hunter22"))
                .isInstanceOf(AuthenticationService.UserAlreadyExistsException.class);
    }
}
