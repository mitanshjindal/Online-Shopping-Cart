// Global variables
let currentUser = null;
let cartItems = [];

// Initialize app on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    updateCartBadge();
    
    // Add search functionality
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchProducts();
            }
        });
    }
});

// Authentication functions
function checkAuthStatus() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            const currentTime = Date.now() / 1000;
            
            if (payload.exp > currentTime) {
                currentUser = {
                    id: localStorage.getItem('userId'),
                    username: localStorage.getItem('username'),
                    token: token
                };
                updateUIForLoggedInUser();
                return true;
            } else {
                logout();
            }
        } catch (error) {
            logout();
        }
    }
    updateUIForLoggedOutUser();
    return false;
}

function updateUIForLoggedInUser() {
    const authLinks = document.getElementById('authLinks');
    const authLinks2 = document.getElementById('authLinks2');
    const userMenu = document.getElementById('userMenu');
    const userName = document.getElementById('userName');
    
    if (authLinks) authLinks.style.display = 'none';
    if (authLinks2) authLinks2.style.display = 'none';
    if (userMenu) userMenu.style.display = 'block';
    if (userName) userName.textContent = currentUser.username;
}

function updateUIForLoggedOutUser() {
    const authLinks = document.getElementById('authLinks');
    const authLinks2 = document.getElementById('authLinks2');
    const userMenu = document.getElementById('userMenu');
    
    if (authLinks) authLinks.style.display = 'block';
    if (authLinks2) authLinks2.style.display = 'block';
    if (userMenu) userMenu.style.display = 'none';
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    localStorage.removeItem('email');
    currentUser = null;
    updateUIForLoggedOutUser();
    showToast('Logged out successfully', 'success');
    if (window.location.pathname !== '/' && window.location.pathname !== '/products') {
        window.location.href = '/';
    }
}

// API functions
async function apiCall(url, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    if (currentUser && currentUser.token) {
        defaultOptions.headers['Authorization'] = `Bearer ${currentUser.token}`;
    }

    const response = await fetch(url, { ...defaultOptions, ...options });
    
    if (response.status === 401) {
        logout();
        throw new Error('Unauthorized');
    }
    
    return response;
}

// Product functions
async function addToCart(productId, quantity = 1) {
    try {
        // Get product details from API
        const response = await fetch(`/api/products/${productId}`);
        if (!response.ok) {
            throw new Error('Product not found');
        }
        
        const product = await response.json();
        
        // Get existing cart from localStorage
        let cart = getCartFromStorage();
        
        // Check if product already exists in cart
        const existingItemIndex = cart.findIndex(item => item.productId === productId);
        
        if (existingItemIndex > -1) {
            // Update quantity of existing item
            cart[existingItemIndex].quantity += quantity;
        } else {
            // Add new item to cart
            cart.push({
                id: Date.now(), // Simple ID generation
                productId: productId,
                product: product,
                quantity: quantity,
                price: product.price
            });
        }
        
        // Save cart to localStorage
        saveCartToStorage(cart);
        
        showToast('Product added to cart!', 'success');
        updateCartBadge();
        
    } catch (error) {
        showToast('Failed to add product to cart: ' + error.message, 'error');
    }
}

async function updateCartBadge() {
    try {
        const totalItems = getCartItemCount();
        const badge = document.getElementById('cartBadge');
        if (badge) {
            badge.textContent = totalItems;
            badge.style.display = totalItems > 0 ? 'block' : 'none';
        }
    } catch (error) {
        console.log('Failed to update cart badge');
    }
}

// Search and filter functions
async function searchProducts() {
    const searchInput = document.getElementById('searchInput');
    const keyword = searchInput.value.trim();
    
    if (keyword) {
        window.location.href = `/products?search=${encodeURIComponent(keyword)}`;
    }
}

function filterByCategory() {
    const categoryFilter = document.getElementById('categoryFilter');
    const category = categoryFilter.value;
    
    if (category) {
        window.location.href = `/products?category=${encodeURIComponent(category)}`;
    } else {
        window.location.href = '/products';
    }
}

// Utility functions
function showToast(message, type = 'info') {
    const toastContainer = document.querySelector('.toast-container') || createToastContainer();
    
    const toastId = 'toast-' + Date.now();
    const bgClass = type === 'success' ? 'bg-success' : 
                   type === 'error' ? 'bg-danger' : 
                   type === 'warning' ? 'bg-warning' : 'bg-info';
    
    const toastHTML = `
        <div id="${toastId}" class="toast ${bgClass} text-white" role="alert">
            <div class="toast-header ${bgClass} text-white border-0">
                <strong class="me-auto">
                    <i class="fas fa-${type === 'success' ? 'check-circle' : 
                                       type === 'error' ? 'exclamation-circle' : 
                                       type === 'warning' ? 'exclamation-triangle' : 'info-circle'} me-2"></i>
                    ${type.charAt(0).toUpperCase() + type.slice(1)}
                </strong>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
            </div>
            <div class="toast-body">
                ${message}
            </div>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, { delay: 4000 });
    toast.show();
    
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

function createToastContainer() {
    const container = document.createElement('div');
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}

function formatPrice(price) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(price);
}

// LocalStorage cart utility functions
function getCartFromStorage() {
    try {
        return JSON.parse(localStorage.getItem('cart') || '[]');
    } catch (error) {
        console.error('Error parsing cart from localStorage:', error);
        return [];
    }
}

function saveCartToStorage(cart) {
    try {
        localStorage.setItem('cart', JSON.stringify(cart));
    } catch (error) {
        console.error('Error saving cart to localStorage:', error);
    }
}

function clearCartStorage() {
    try {
        localStorage.removeItem('cart');
        updateCartBadge();
        showToast('Cart cleared!', 'success');
    } catch (error) {
        console.error('Error clearing cart from localStorage:', error);
    }
}

function getCartItemCount() {
    const cart = getCartFromStorage();
    return cart.reduce((sum, item) => sum + item.quantity, 0);
}

function getCartTotal() {
    const cart = getCartFromStorage();
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

// Debug function to view cart contents
function debugCart() {
    const cart = getCartFromStorage();
    console.log('Current cart contents:', cart);
    console.log('Total items:', getCartItemCount());
    console.log('Total value:', getCartTotal());
    return cart;
}

// Order management functions
function getOrdersFromStorage() {
    try {
        return JSON.parse(localStorage.getItem('orders') || '[]');
    } catch (error) {
        console.error('Error parsing orders from localStorage:', error);
        return [];
    }
}

function saveOrderToStorage(order) {
    try {
        let orders = getOrdersFromStorage();
        orders.unshift(order); // Add to beginning
        localStorage.setItem('orders', JSON.stringify(orders));
    } catch (error) {
        console.error('Error saving order to localStorage:', error);
    }
}

function clearOrderHistory() {
    try {
        localStorage.removeItem('orders');
        showToast('Order history cleared!', 'success');
    } catch (error) {
        console.error('Error clearing order history:', error);
    }
}

function debugOrders() {
    const orders = getOrdersFromStorage();
    console.log('Order history:', orders);
    console.log('Total orders:', orders.length);
    return orders;
}

// Export functions for other scripts
window.app = {
    checkAuthStatus,
    logout,
    apiCall,
    addToCart,
    updateCartBadge,
    searchProducts,
    filterByCategory,
    showToast,
    formatPrice,
    getCartFromStorage,
    saveCartToStorage,
    clearCartStorage,
    getCartItemCount,
    getCartTotal,
    debugCart,
    getOrdersFromStorage,
    saveOrderToStorage,
    clearOrderHistory,
    debugOrders
};