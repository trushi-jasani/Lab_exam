package com.first.labexam.config;

import com.first.labexam.entity.User;
import com.first.labexam.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class PasswordGenerator implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public PasswordGenerator(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        List<User> users = userRepository.findAll();
        String encodedPassword = passwordEncoder.encode("password123");
        
        for (User user : users) {
            user.setPassword(encodedPassword);
            userRepository.save(user);
        }

        System.out.println("=====================================================");
        System.out.println(">>> ALL USER PASSWORDS RESET TO: password123");
        System.out.println(">>> Demo Professor: professor@test.com / password123");
        System.out.println(">>> Demo Student:   student@test.com   / password123 (or 23IT001)");
        System.out.println("=====================================================");
    }
}