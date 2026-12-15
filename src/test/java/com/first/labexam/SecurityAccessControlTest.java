package com.first.labexam;

import com.first.labexam.security.JwtService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:securitytestdb;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureMockMvc
public class SecurityAccessControlTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Test
    @DisplayName("No token -> 401 Unauthorized on /api/admin/hods")
    public void testNoTokenReturns401OnAdminHods() throws Exception {
        mockMvc.perform(get("/api/admin/hods"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.error", is("Unauthorized")))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @DisplayName("Invalid token -> 401 Unauthorized on /api/admin/hods")
    public void testInvalidTokenReturns401OnAdminHods() throws Exception {
        mockMvc.perform(get("/api/admin/hods")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.error", is("Unauthorized")))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @DisplayName("Student token -> 403 Forbidden on /api/admin/hods")
    public void testStudentTokenReturns403OnAdminHods() throws Exception {
        String studentToken = jwtService.generateToken(1L, "student@test.com", "STUDENT");

        mockMvc.perform(get("/api/admin/hods")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.error", is("Forbidden")))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @DisplayName("Professor token -> 403 Forbidden on /api/student/dashboard/1")
    public void testProfessorTokenReturns403OnStudentDashboard() throws Exception {
        String professorToken = jwtService.generateToken(2L, "professor@test.com", "PROFESSOR");

        mockMvc.perform(get("/api/student/dashboard/1")
                        .header("Authorization", "Bearer " + professorToken))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.error", is("Forbidden")))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @DisplayName("PermitAll GET /api/test without token succeeds (200 OK)")
    public void testPermitAllTestEndpoint() throws Exception {
        mockMvc.perform(get("/api/test"))
                .andExpect(status().isOk())
                .andExpect(content().string("Backend is working!"));
    }

    @Test
    @DisplayName("PermitAll POST /api/auth/login without token does not return 401 or 403")
    public void testPermitAllLoginEndpoint() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"nonexistent@ddu.ac.in\",\"password\":\"wrong\"}"))
                .andExpect(status().is(not(401)))
                .andExpect(status().is(not(403)));
    }
}
