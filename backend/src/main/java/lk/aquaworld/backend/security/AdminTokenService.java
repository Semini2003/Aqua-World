package lk.aquaworld.backend.security;

import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Keeps admin login tokens in memory.
 * A token is created when an ADMIN user logs in and is checked on every
 * protected request. Restarting the backend logs every admin out.
 */
@Service
public class AdminTokenService {

    private static final long TOKEN_LIFETIME_MILLIS = 8L * 60 * 60 * 1000; // 8 hours

    private record Session(Long userId, long expiresAt) {
    }

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    public String issue(Long userId) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.put(token, new Session(userId, System.currentTimeMillis() + TOKEN_LIFETIME_MILLIS));
        return token;
    }

    /** Returns the user id for a valid token, or null if the token is unknown or expired. */
    public Long validate(String token) {
        if (token == null) {
            return null;
        }
        Session session = sessions.get(token);
        if (session == null) {
            return null;
        }
        if (session.expiresAt() < System.currentTimeMillis()) {
            sessions.remove(token);
            return null;
        }
        return session.userId();
    }

    public void revoke(String token) {
        if (token != null) {
            sessions.remove(token);
        }
    }
}
