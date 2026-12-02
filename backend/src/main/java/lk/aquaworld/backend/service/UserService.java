
package lk.aquaworld.backend.service;

import lk.aquaworld.backend.entity.User;
import lk.aquaworld.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User registerUser(User user) {

        if (userRepository.findByEmail(user.getEmail()).isPresent()) {
            throw new RuntimeException("Email already exists!");
        }

        user.setPasswordHash(
                passwordEncoder.encode(user.getPasswordHash())
        );

        user.setCreatedAt(LocalDateTime.now());

        // Every new registration gets CUSTOMER role.
        user.setRole("CUSTOMER");

        return userRepository.save(user);
    }

    // Set or reset Admin password
    public void updateAdminPassword(String email, String newPassword) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Admin account not found!")
                );

        user.setPasswordHash(
                passwordEncoder.encode(newPassword)
        );

        user.setRole("ADMIN");

        userRepository.save(user);
    }

    public User loginUser(String email, String password) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Invalid email or password!")
                );

        if (!passwordEncoder.matches(
                password, user.getPasswordHash())) {

            throw new RuntimeException("Invalid email or password!");
        }

        return user;
    }
}
