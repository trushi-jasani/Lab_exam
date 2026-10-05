package com.first.labexam.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        final String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        final String jwt = authHeader.substring(7);

        if (jwtService.isValid(jwt)) {
            String clientIp = extractClientIp(request);
            String tokenIp = jwtService.extractIp(jwt);

            // IP Binding Validation: If IP claim is present, ensure client IP matches token IP
            if (tokenIp != null && !tokenIp.isBlank() && clientIp != null && !clientIp.isBlank()) {
                if (!isIpMatch(tokenIp, clientIp)) {
                    SecurityContextHolder.clearContext();
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"error\": \"Unauthorized: Client IP address changed during session.\"}");
                    return;
                }
            }

            String email = jwtService.extractEmail(jwt);
            String role = jwtService.extractRole(jwt);
            Long userId = jwtService.extractUserId(jwt);

            if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                String authorityRole = role != null && !role.startsWith("ROLE_") ? "ROLE_" + role : (role != null ? role : "ROLE_USER");
                List<SimpleGrantedAuthority> authorities = Collections.singletonList(new SimpleGrantedAuthority(authorityRole));

                CustomUserPrincipal principal = new CustomUserPrincipal(userId, email, role);

                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        authorities
                );
                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authToken);
            }
        }

        filterChain.doFilter(request, response);
    }

    private String extractClientIp(HttpServletRequest request) {
        if (request == null) return null;
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isBlank()) {
            return xForwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private boolean isIpMatch(String tokenIp, String clientIp) {
        if (tokenIp.equalsIgnoreCase(clientIp)) return true;
        // Normalize localhost representations (IPv4 vs IPv6)
        boolean isTokenLocal = tokenIp.equals("127.0.0.1") || tokenIp.equals("0:0:0:0:0:0:0:1") || tokenIp.equalsIgnoreCase("localhost");
        boolean isClientLocal = clientIp.equals("127.0.0.1") || clientIp.equals("0:0:0:0:0:0:0:1") || clientIp.equalsIgnoreCase("localhost");
        return isTokenLocal && isClientLocal;
    }
}
