package com.promptpack.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Service pour gérer les utilisateurs.
 * Permet de promouvoir, désactiver, et gérer les rôles des utilisateurs.
 */
@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Trouve un utilisateur par son ID
     */
    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }

    /**
     * Trouve un utilisateur par son email
     */
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    /**
     * Trouve tous les utilisateurs
     */
    public List<User> findAll() {
        return userRepository.findAll();
    }

    /**
     * Trouve tous les administrateurs
     */
    public List<User> findAllAdmins() {
        return userRepository.findByRole(Role.ADMIN);
    }

    /**
     * Trouve tous les utilisateurs normaux (non-admin)
     */
    public List<User> findAllUsers() {
        return userRepository.findByRole(Role.USER);
    }

    /**
     * Crée un nouvel utilisateur
     */
    public User createUser(User user) {
        return userRepository.save(user);
    }

    /**
     * Met à jour un utilisateur
     */
    public User updateUser(Long id, User updatedUser) {
        User existingUser = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé avec l'ID: " + id));
        
        existingUser.setEmail(updatedUser.getEmail());
        existingUser.setPasswordHash(updatedUser.getPasswordHash());
        existingUser.setRole(updatedUser.getRole());
        
        return userRepository.save(existingUser);
    }

    /**
     * Met à jour le rôle d'un utilisateur
     */
    public User updateUserRole(Long id, Role role) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé avec l'ID: " + id));
        
        user.setRole(role);
        return userRepository.save(user);
    }

    /**
     * Promouvoir un utilisateur en ADMIN
     */
    public User promoteToAdmin(Long id) {
        return updateUserRole(id, Role.ADMIN);
    }

    /**
     * Rétrograder un ADMIN en USER
     */
    public User demoteToUser(Long id) {
        // Ne pas permettre de rétrograder le dernier admin
        List<User> admins = userRepository.findByRole(Role.ADMIN);
        if (admins.size() <= 1) {
            throw new RuntimeException("Impossible de rétrograder le dernier administrateur");
        }
        return updateUserRole(id, Role.USER);
    }

    /**
     * Supprime un utilisateur
     */
    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }

    /**
     * Vérifie si un utilisateur existe
     */
    public boolean existsById(Long id) {
        return userRepository.existsById(id);
    }

    /**
     * Vérifie si un email existe
     */
    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    /**
     * Vérifie si un admin existe
     */
    public boolean existsAdmin() {
        return userRepository.existsByRole(Role.ADMIN);
    }

    /**
     * Compte le nombre total d'utilisateurs
     */
    public long count() {
        return userRepository.count();
    }

    /**
     * Compte le nombre d'admins
     */
    public long countAdmins() {
        return userRepository.countByRole(Role.ADMIN);
    }

    /**
     * Compte le nombre d'utilisateurs normaux
     */
    public long countUsers() {
        return userRepository.countByRole(Role.USER);
    }

    /**
     * Trouve tous les utilisateurs avec pagination
     */
    @Transactional(readOnly = true)
    public Page<User> findAllWithPagination(Pageable pageable) {
        return userRepository.findAll(pageable);
    }

    /**
     * Trouve les utilisateurs par email avec pagination
     */
    @Transactional(readOnly = true)
    public Page<User> findByEmailContaining(Pageable pageable, String email) {
        return userRepository.findByEmailContainingIgnoreCase(pageable, email);
    }

    /**
     * Trouve les utilisateurs par rôle avec pagination
     */
    @Transactional(readOnly = true)
    public Page<User> findByRole(Pageable pageable, Role role) {
        return userRepository.findByRole(pageable, role);
    }

    /**
     * Trouve les utilisateurs par email et rôle avec pagination
     */
    @Transactional(readOnly = true)
    public Page<User> findByEmailContainingAndRole(Pageable pageable, String email, Role role) {
        Page<User> usersPage = userRepository.findByEmailContainingIgnoreCase(pageable, email);
        List<User> filtered = usersPage.getContent().stream()
                .filter(u -> u.getRole() == role)
                .collect(Collectors.toList());
        return new PageImpl<>(filtered, pageable, filtered.size());
    }
}