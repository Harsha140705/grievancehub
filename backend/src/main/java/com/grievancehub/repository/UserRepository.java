package com.grievancehub.repository;

import com.grievancehub.model.entity.User;
import com.grievancehub.model.enums.Sector;
import com.grievancehub.model.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRoleAndSector(UserRole role, Sector sector);
}
