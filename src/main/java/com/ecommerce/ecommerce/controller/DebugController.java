package com.ecommerce.ecommerce.controller;

import com.ecommerce.ecommerce.security.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/debug")
@CrossOrigin(origins = "*")
public class DebugController {

    @GetMapping("/auth")
    public ResponseEntity<?> checkAuth() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            Map<String, Object> debugInfo = new HashMap<>();
            
            if (authentication == null) {
                debugInfo.put("status", "No authentication");
                debugInfo.put("message", "SecurityContext authentication is null");
            } else {
                debugInfo.put("status", "Authentication found");
                debugInfo.put("authenticated", authentication.isAuthenticated());
                debugInfo.put("principalType", authentication.getPrincipal().getClass().getName());
                debugInfo.put("principal", authentication.getPrincipal().toString());
                debugInfo.put("authorities", authentication.getAuthorities());
                
                if (authentication.getPrincipal() instanceof UserPrincipal) {
                    UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
                    debugInfo.put("userId", userPrincipal.getId());
                    debugInfo.put("username", userPrincipal.getUsername());
                    debugInfo.put("message", "UserPrincipal found - authentication should work");
                } else {
                    debugInfo.put("message", "Principal is not UserPrincipal - this is the issue");
                }
            }
            
            return ResponseEntity.ok(debugInfo);
        } catch (Exception e) {
            Map<String, Object> errorInfo = new HashMap<>();
            errorInfo.put("status", "Error");
            errorInfo.put("message", "Exception occurred: " + e.getMessage());
            errorInfo.put("exception", e.getClass().getName());
            return ResponseEntity.ok(errorInfo);
        }
    }
}