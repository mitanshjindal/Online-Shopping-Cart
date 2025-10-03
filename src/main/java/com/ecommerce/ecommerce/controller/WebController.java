package com.ecommerce.ecommerce.controller;

import com.ecommerce.ecommerce.service.ProductService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
public class WebController {

    @Autowired
    private ProductService productService;

    @GetMapping("/")
    public String home(Model model) {
        model.addAttribute("products", productService.getAvailableProducts());
        model.addAttribute("categories", productService.getAllCategories());
        return "index";
    }

    @GetMapping("/home")
    public String homeAlias(Model model) {
        return home(model);
    }

    @GetMapping("/products")
    public String products(Model model, @RequestParam(required = false) String category,
                          @RequestParam(required = false) String search) {
        if (category != null && !category.isEmpty()) {
            model.addAttribute("products", productService.getProductsByCategory(category));
        } else if (search != null && !search.isEmpty()) {
            model.addAttribute("products", productService.searchProducts(search));
        } else {
            model.addAttribute("products", productService.getAvailableProducts());
        }
        model.addAttribute("categories", productService.getAllCategories());
        return "products";
    }

    @GetMapping("/products/{id}")
    public String productDetail(@PathVariable Long id, Model model) {
        productService.getProductById(id).ifPresent(product -> 
            model.addAttribute("product", product));
        return "product-detail";
    }

    @GetMapping("/auth/login")
    public String login() {
        return "login";
    }

    @GetMapping("/auth/register")
    public String register() {
        return "register";
    }

    @GetMapping("/cart")
    public String cart() {
        return "cart";
    }

    @GetMapping("/orders")
    public String orders() {
        return "orders";
    }

    @GetMapping("/profile")
    public String profile() {
        return "profile";
    }

    @GetMapping("/add-product")
    public String addProduct() {
        return "add-product";
    }
}