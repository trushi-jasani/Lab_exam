package com.first.labexam.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(nullable = false)
    private String name; // Alias for fullName

    @Column(unique = true)
    private String email;

    @Column(name = "password_hash")
    private String passwordHash;

    private String password; // Alias for passwordHash

    @Column(name = "roll_number", unique = true)
    private String rollNumber;

    @Column(name = "enrollment_number", unique = true)
    private String enrollmentNumber; // Alias for rollNumber

    @Column(nullable = false)
    private String role; // 'STUDENT', 'PROFESSOR'

    private String department;

    private String batch;

    private Integer semester;

    @Column(name = "profile_image")
    private String profileImage;

    private String status;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public User() {
    }

    public User(Long id, String fullName, String name, String email, String passwordHash, String password, String rollNumber, String enrollmentNumber, String role, String department, String batch, Integer semester, String profileImage, String status, LocalDateTime createdAt) {
        this.id = id;
        this.fullName = fullName;
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.password = password;
        this.rollNumber = rollNumber;
        this.enrollmentNumber = enrollmentNumber;
        this.role = role;
        this.department = department;
        this.batch = batch;
        this.semester = semester;
        this.profileImage = profileImage;
        this.status = status;
        this.createdAt = createdAt;
    }

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = "ACTIVE";
        }
        if (fullName == null && name != null) {
            fullName = name;
        }
        if (name == null && fullName != null) {
            name = fullName;
        }
        if (passwordHash == null && password != null) {
            passwordHash = password;
        }
        if (password == null && passwordHash != null) {
            password = passwordHash;
        }
        if (rollNumber == null && enrollmentNumber != null) {
            rollNumber = enrollmentNumber;
        }
        if (enrollmentNumber == null && rollNumber != null) {
            enrollmentNumber = rollNumber;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName != null ? fullName : name;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
        if (this.name == null) {
            this.name = fullName;
        }
    }

    public String getName() {
        return name != null ? name : fullName;
    }

    public void setName(String name) {
        this.name = name;
        if (this.fullName == null) {
            this.fullName = name;
        }
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPasswordHash() {
        return passwordHash != null ? passwordHash : password;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
        if (this.password == null) {
            this.password = passwordHash;
        }
    }

    public String getPassword() {
        return password != null ? password : passwordHash;
    }

    public void setPassword(String password) {
        this.password = password;
        if (this.passwordHash == null) {
            this.passwordHash = password;
        }
    }

    public String getRollNumber() {
        return rollNumber != null ? rollNumber : enrollmentNumber;
    }

    public void setRollNumber(String rollNumber) {
        this.rollNumber = rollNumber;
        if (this.enrollmentNumber == null) {
            this.enrollmentNumber = rollNumber;
        }
    }

    public String getEnrollmentNumber() {
        return enrollmentNumber != null ? enrollmentNumber : rollNumber;
    }

    public void setEnrollmentNumber(String enrollmentNumber) {
        this.enrollmentNumber = enrollmentNumber;
        if (this.rollNumber == null) {
            this.rollNumber = enrollmentNumber;
        }
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getBatch() {
        return batch;
    }

    public void setBatch(String batch) {
        this.batch = batch;
    }

    public Integer getSemester() {
        return semester;
    }

    public void setSemester(Integer semester) {
        this.semester = semester;
    }

    public String getProfileImage() {
        return profileImage;
    }

    public void setProfileImage(String profileImage) {
        this.profileImage = profileImage;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}