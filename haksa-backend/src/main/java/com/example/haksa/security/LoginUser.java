package com.example.haksa.security;

import com.example.haksa.domain.AppUser;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.io.Serializable;
import java.util.Collection;
import java.util.List;

/** 세션에 저장되는 로그인 사용자 */
public class LoginUser implements UserDetails, Serializable {

    private final Long id;
    private final String username;
    private final String password;
    private final AppUser.Role role;
    private final String displayName;
    private final Long studentId;

    public LoginUser(AppUser u) {
        this.id = u.getId();
        this.username = u.getUsername();
        this.password = u.getPassword();
        this.role = u.getRole();
        this.displayName = u.getDisplayName();
        this.studentId = u.getStudentId();
    }

    public boolean isAdmin() {
        return role == AppUser.Role.ADMIN;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override public String getPassword() { return password; }
    @Override public String getUsername() { return username; }
    public Long getId() { return id; }
    public AppUser.Role getRole() { return role; }
    public String getDisplayName() { return displayName; }
    public Long getStudentId() { return studentId; }
}
