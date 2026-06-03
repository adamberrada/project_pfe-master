package com.anouar.elearning.auth.config;

import com.anouar.elearning.auth.entity.AccountStatus;
import com.anouar.elearning.auth.entity.ERole;
import com.anouar.elearning.auth.entity.User;
import com.anouar.elearning.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.findByEmail("admin@elearning.com").isEmpty()) {
            User admin = User.builder()
                    .firstname("Admin")
                    .lastname("System")
                    .email("admin@elearning.com")
                    .password(passwordEncoder.encode("admin123"))
                    .role(ERole.ROLE_ADMIN)
                    .status(AccountStatus.ACTIVE)
                    .emailVerified(true)
                    .phoneVerified(true)
                    .language("fr")
                    .build();
            userRepository.save(admin);
            System.out.println("Default admin user created: admin@elearning.com / admin123");
        }

        if (userRepository.findByEmail("jean.dupont@email.com").isEmpty()) {
            User instructor = User.builder()
                    .firstname("Jean")
                    .lastname("Dupont")
                    .email("jean.dupont@email.com")
                    .password(passwordEncoder.encode("password123"))
                    .role(ERole.ROLE_INSTRUCTOR)
                    .status(AccountStatus.ACTIVE)
                    .bio("Formateur en développement web avec 10 ans d'expérience")
                    .phone("+212600000002")
                    .emailVerified(true)
                    .phoneVerified(true)
                    .language("fr")
                    .build();
            userRepository.save(instructor);
            System.out.println("Default instructor user created: jean.dupont@email.com / password123");
        }

        if (userRepository.findByEmail("marie.martin@email.com").isEmpty()) {
            User learner = User.builder()
                    .firstname("Marie")
                    .lastname("Martin")
                    .email("marie.martin@email.com")
                    .password(passwordEncoder.encode("password123"))
                    .role(ERole.ROLE_STUDENT)
                    .status(AccountStatus.ACTIVE)
                    .bio("Apprenante passionnée par le développement")
                    .phone("+212600000003")
                    .emailVerified(true)
                    .phoneVerified(true)
                    .language("fr")
                    .build();
            userRepository.save(learner);
            System.out.println("Default learner user created: marie.martin@email.com / password123");
        }
    }
}
