package com.ecommerce.ecommerce.service;

import com.ecommerce.ecommerce.dto.ProductRequest;
import com.ecommerce.ecommerce.entity.Product;
import com.ecommerce.ecommerce.entity.User;
import com.ecommerce.ecommerce.repository.ProductRepository;
import com.ecommerce.ecommerce.repository.UserRepository;
import com.ecommerce.ecommerce.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ProductService {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    private UserPrincipal getCurrentUserPrincipal() {
        try {
            Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            if (principal instanceof UserPrincipal) {
                return (UserPrincipal) principal;
            } else if (principal instanceof String) {
                throw new RuntimeException("Please log in to manage products");
            } else {
                throw new RuntimeException("Please log in to manage products");
            }
        } catch (Exception e) {
            throw new RuntimeException("Please log in to manage products");
        }
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public List<Product> getAvailableProducts() {
        return productRepository.findAvailableProducts();
    }

    public Optional<Product> getProductById(Long id) {
        return productRepository.findById(id);
    }

    public List<Product> getProductsByCategory(String category) {
        return productRepository.findByCategory(category);
    }

    public List<Product> searchProducts(String keyword) {
        return productRepository.searchProducts(keyword);
    }

    public List<String> getAllCategories() {
        return productRepository.findAllCategories();
    }

    public List<Product> getUserProducts() {
        UserPrincipal userPrincipal = getCurrentUserPrincipal();
        return productRepository.findByUserId(userPrincipal.getId());
    }

    public Product createProduct(ProductRequest productRequest) {
        UserPrincipal userPrincipal = getCurrentUserPrincipal();
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Product product = new Product();
        product.setName(productRequest.getName());
        product.setDescription(productRequest.getDescription());
        product.setPrice(productRequest.getPrice());
        product.setStockQuantity(productRequest.getStockQuantity());
        product.setImageUrl(productRequest.getImageUrl());
        product.setCategory(productRequest.getCategory());
        product.setUser(user);

        return productRepository.save(product);
    }

    public Product updateProduct(Long id, ProductRequest productRequest) {
        UserPrincipal userPrincipal = getCurrentUserPrincipal();
        
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        // Check if the current user is the owner of the product
        if (!product.getUser().getId().equals(userPrincipal.getId())) {
            throw new RuntimeException("You can only update your own products");
        }

        product.setName(productRequest.getName());
        product.setDescription(productRequest.getDescription());
        product.setPrice(productRequest.getPrice());
        product.setStockQuantity(productRequest.getStockQuantity());
        product.setImageUrl(productRequest.getImageUrl());
        product.setCategory(productRequest.getCategory());

        return productRepository.save(product);
    }

    public void deleteProduct(Long id) {
        UserPrincipal userPrincipal = getCurrentUserPrincipal();
        
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        // Check if the current user is the owner of the product
        if (!product.getUser().getId().equals(userPrincipal.getId())) {
            throw new RuntimeException("You can only delete your own products");
        }

        productRepository.delete(product);
    }
}