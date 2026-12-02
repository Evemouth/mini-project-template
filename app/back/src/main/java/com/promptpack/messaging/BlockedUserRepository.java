package com.promptpack.messaging;

import com.promptpack.user.User;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BlockedUserRepository extends JpaRepository<BlockedUser, Long> {

    boolean existsByBlockerAndBlocked(User blocker, User blocked);

    void deleteByBlockerAndBlocked(User blocker, User blocked);

    List<BlockedUser> findByBlocker(User blocker);

    /** vrai si un blocage existe dans un sens OU dans l'autre entre les deux utilisateurs */
    @Query("""
        SELECT COUNT(b) > 0 FROM BlockedUser b
        WHERE (b.blocker = :a AND b.blocked = :b) OR (b.blocker = :b AND b.blocked = :a)
        """)
    boolean existsBetween(@Param("a") User a, @Param("b") User b);
}
