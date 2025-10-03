package com.ecommerce.ecommerce.service;

import com.ecommerce.ecommerce.entity.*;
import com.ecommerce.ecommerce.repository.*;
import com.ecommerce.ecommerce.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private CartItemRepository cartItemRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CartService cartService;

    private UserPrincipal getCurrentUserPrincipal() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UserPrincipal) {
            return (UserPrincipal) principal;
        } else if (principal instanceof String) {
            // Handle case where JWT filter sets username as string
            throw new RuntimeException("Authentication error: Please log in again");
        } else {
            throw new RuntimeException("Authentication error: Invalid principal type");
        }
    }

    public List<Order> getUserOrders() {
        UserPrincipal userPrincipal = getCurrentUserPrincipal();
        return orderRepository.findByUserIdOrderByOrderDateDesc(userPrincipal.getId());
    }

    public Optional<Order> getOrderById(Long id) {
        UserPrincipal userPrincipal = getCurrentUserPrincipal();
        Optional<Order> order = orderRepository.findById(id);
        
        if (order.isPresent() && !order.get().getUser().getId().equals(userPrincipal.getId())) {
            throw new RuntimeException("You can only view your own orders");
        }
        
        return order;
    }

    @Transactional
    public Order createOrder(String shippingAddress, String paymentMethod) {
        UserPrincipal userPrincipal = getCurrentUserPrincipal();
        
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<CartItem> cartItems = cartItemRepository.findByUserId(userPrincipal.getId());
        
        if (cartItems.isEmpty()) {
            throw new RuntimeException("Cart is empty");
        }

        // Calculate total amount
        BigDecimal totalAmount = cartItems.stream()
                .map(CartItem::getTotalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Create order
        Order order = new Order(user, totalAmount, shippingAddress, paymentMethod);
        order = orderRepository.save(order);

        // Create order items and update product stock
        for (CartItem cartItem : cartItems) {
            Product product = cartItem.getProduct();
            
            // Check stock availability
            if (product.getStockQuantity() < cartItem.getQuantity()) {
                throw new RuntimeException("Insufficient stock for product: " + product.getName());
            }

            // Create order item
            OrderItem orderItem = new OrderItem(order, product, cartItem.getQuantity(), cartItem.getPrice());
            orderItemRepository.save(orderItem);

            // Update product stock
            product.setStockQuantity(product.getStockQuantity() - cartItem.getQuantity());
            productRepository.save(product);
        }

        // Clear cart after successful order
        cartService.clearCart();

        return order;
    }

    public Order updateOrderStatus(Long orderId, Order.OrderStatus status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        order.setStatus(status);
        return orderRepository.save(order);
    }

    public List<OrderItem> getOrderItems(Long orderId) {
        UserPrincipal userPrincipal = getCurrentUserPrincipal();
        
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getUser().getId().equals(userPrincipal.getId())) {
            throw new RuntimeException("You can only view items from your own orders");
        }

        return orderItemRepository.findByOrderId(orderId);
    }
}