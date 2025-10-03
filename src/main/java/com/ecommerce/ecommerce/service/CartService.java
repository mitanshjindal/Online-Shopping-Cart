package com.ecommerce.ecommerce.service;

import com.ecommerce.ecommerce.entity.CartItem;
import com.ecommerce.ecommerce.entity.Product;
import com.ecommerce.ecommerce.entity.User;
import com.ecommerce.ecommerce.repository.CartItemRepository;
import com.ecommerce.ecommerce.repository.ProductRepository;
import com.ecommerce.ecommerce.repository.UserRepository;
import com.ecommerce.ecommerce.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
public class CartService {

    @Autowired
    private CartItemRepository cartItemRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User getCurrentUser() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
                UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
                return userRepository.findById(userPrincipal.getId())
                    .orElseThrow(() -> new RuntimeException("User not found"));
            } else {
                // For anonymous users, get or create a guest user
                return getOrCreateGuestUser();
            }
        } catch (Exception e) {
            // If any authentication error, fall back to guest user
            return getOrCreateGuestUser();
        }
    }

    private User getOrCreateGuestUser() {
        // Find existing guest user
        Optional<User> existingGuestUser = userRepository.findByUsername("guest_user");
        if (existingGuestUser.isPresent()) {
            return existingGuestUser.get();
        }

        // Create new guest user with all required fields
        try {
            User guestUser = new User();
            guestUser.setUsername("guest_user");
            guestUser.setEmail("guest@ecommerce.local"); 
            guestUser.setPassword(passwordEncoder.encode("guest123")); // Properly encoded password
            guestUser.setFullName("Guest User"); // Required field
            guestUser.setPhone("000-000-0000");
            guestUser.setAddress("Guest Address");
            guestUser.setRole(User.Role.USER);
            
            return userRepository.save(guestUser);
        } catch (Exception e) {
            // If guest user creation fails, throw a helpful error
            throw new RuntimeException("Unable to create guest user for cart operations: " + e.getMessage());
        }
    }



    public List<CartItem> getCartItems() {
        User user = getCurrentUser();
        return cartItemRepository.findByUserId(user.getId());
    }

    public CartItem addToCart(Long productId, Integer quantity) {
        User user = getCurrentUser(); // Will always return a user (logged in or guest)
        
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        if (product.getStockQuantity() < quantity) {
            throw new RuntimeException("Insufficient stock");
        }

        Optional<CartItem> existingCartItem = cartItemRepository.findByUserIdAndProductId(user.getId(), productId);
        
        if (existingCartItem.isPresent()) {
            CartItem cartItem = existingCartItem.get();
            cartItem.setQuantity(cartItem.getQuantity() + quantity);
            return cartItemRepository.save(cartItem);
        } else {
            CartItem cartItem = new CartItem(user, product, quantity);
            return cartItemRepository.save(cartItem);
        }
    }

    public CartItem updateCartItem(Long cartItemId, Integer quantity) {
        User user = getCurrentUser(); // Will always return a user (logged in or guest)
        
        CartItem cartItem = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new RuntimeException("Cart item not found"));

        if (!cartItem.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("You can only update your own cart items");
        }

        if (cartItem.getProduct().getStockQuantity() < quantity) {
            throw new RuntimeException("Insufficient stock");
        }

        cartItem.setQuantity(quantity);
        return cartItemRepository.save(cartItem);
    }

    public void removeFromCart(Long cartItemId) {
        User user = getCurrentUser(); // Will always return a user (logged in or guest)
        
        CartItem cartItem = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new RuntimeException("Cart item not found"));

        if (!cartItem.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("You can only remove your own cart items");
        }

        cartItemRepository.delete(cartItem);
    }

    @Transactional
    public void clearCart() {
        User user = getCurrentUser(); // Will always return a user (logged in or guest)
        cartItemRepository.deleteByUserId(user.getId());
    }

    public BigDecimal getCartTotal() {
        User user = getCurrentUser(); // Will always return a user (logged in or guest)
        Double total = cartItemRepository.calculateCartTotal(user.getId());
        return total != null ? BigDecimal.valueOf(total) : BigDecimal.ZERO;
    }
}