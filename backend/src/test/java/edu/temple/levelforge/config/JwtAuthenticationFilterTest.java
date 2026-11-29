package edu.temple.levelforge.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import edu.temple.levelforge.service.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.test.util.ReflectionTestUtils;

/** A bad login token must never break a request; it just means "not logged in". */
class JwtAuthenticationFilterTest {

    private static final String SECRET = "167ca0cb65147113fb5630469ed53dcbc62c79b114914b2b7f9e81889a687c1c";
    private static final String OTHER_SECRET = "0000000000000000000000000000000000000000000000000000000000000000";

    private UserDetailsService userDetails;
    private JwtAuthenticationFilter filter;

    private static JwtService jwtService(String secret, long expirationMs) {
        JwtService service = new JwtService();
        ReflectionTestUtils.setField(service, "secretKey", secret);
        ReflectionTestUtils.setField(service, "jwtExpiration", expirationMs);
        return service;
    }

    @BeforeEach
    void setUp() {
        userDetails = mock(UserDetailsService.class);
        when(userDetails.loadUserByUsername("dylan"))
                .thenReturn(User.withUsername("dylan").password("hash").roles("USER").build());
        when(userDetails.loadUserByUsername("ghost")).thenThrow(new UsernameNotFoundException("ghost"));
        filter = new JwtAuthenticationFilter(jwtService(SECRET, 60_000), userDetails);
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    /** Runs the filter and returns true if the request went on down the chain. */
    private boolean run(String token) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/levels");
        request.addHeader("Authorization", "Bearer " + token);
        MockFilterChain chain = new MockFilterChain();
        filter.doFilter(request, new MockHttpServletResponse(), chain);
        return chain.getRequest() != null;
    }

    @Test
    void aValidTokenLogsTheUserIn() throws Exception {
        assertThat(run(jwtService(SECRET, 60_000).generateToken("dylan"))).isTrue();
        assertThat(SecurityContextHolder.getContext().getAuthentication().getName()).isEqualTo("dylan");
    }

    @Test
    void garbageTokenIsTreatedAsLoggedOut() throws Exception {
        assertThat(run("not-a-jwt")).isTrue();
        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    void expiredTokenIsTreatedAsLoggedOut() throws Exception {
        assertThat(run(jwtService(SECRET, -1_000).generateToken("dylan"))).isTrue();
        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    void tokenSignedWithAnOldSecretIsTreatedAsLoggedOut() throws Exception {
        assertThat(run(jwtService(OTHER_SECRET, 60_000).generateToken("dylan"))).isTrue();
        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    void tokenForADeletedUserIsTreatedAsLoggedOut() throws Exception {
        assertThat(run(jwtService(SECRET, 60_000).generateToken("ghost"))).isTrue();
        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }
}
