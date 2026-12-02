package lk.aquaworld.backend.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lk.aquaworld.backend.entity.User;
import lk.aquaworld.backend.repository.UserRepository;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

/**
 * Blocks admin-only endpoints unless the request carries a valid admin token:
 * Authorization: Bearer TOKEN
 *
 * Protected:
 *  - everything under /api/admin
 *  - product create / update / delete (POST, PUT, PATCH, DELETE on /api/products)
 *  - the list of all users, all orders, all addresses and all order items
 *  - creating raw orders (customers use /api/checkout instead)
 *
 * Still public (the customer website needs them): GET products, categories,
 * delivery zones, login, register, checkout, and a customer's own orders.
 */
@Component
public class AdminAuthInterceptor implements HandlerInterceptor {

    private final AdminTokenService tokenService;
    private final UserRepository userRepository;

    public AdminAuthInterceptor(AdminTokenService tokenService, UserRepository userRepository) {
        this.tokenService = tokenService;
        this.userRepository = userRepository;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {

        String method = request.getMethod();

        // CORS preflight requests never carry the token
        if ("OPTIONS".equalsIgnoreCase(method)) {
            return true;
        }

        if (!isProtected(method, normalizedPath(request))) {
            return true;
        }

        String header = request.getHeader("Authorization");
        String token = (header != null && header.startsWith("Bearer ")) ? header.substring(7).trim() : null;

        Long userId = tokenService.validate(token);
        if (userId == null) {
            reject(response, HttpServletResponse.SC_UNAUTHORIZED, "Admin login required.");
            return false;
        }

        User user = userRepository.findById(userId).orElse(null);
        if (user == null || !"ADMIN".equals(user.getRole())) {
            reject(response, HttpServletResponse.SC_FORBIDDEN, "Admin access only.");
            return false;
        }

        return true;
    }

    private boolean isProtected(String method, String path) {
        if (path.equals("/api/admin") || path.startsWith("/api/admin/")) {
            return true;
        }

        boolean isRead = "GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method);

        if (path.equals("/api/products") || path.startsWith("/api/products/")) {
            return !isRead;
        }
        if (path.equals("/api/users")) {
            return isRead;
        }
        // GET all orders, or POST a raw order
        if (path.equals("/api/orders")) {
            return true;
        }
        if (path.equals("/api/addresses")) {
            return true;
        }
        return path.equals("/api/order-items");
    }

    private String normalizedPath(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        return path;
    }

    private void reject(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"message\":\"" + message + "\"}");
    }
}
