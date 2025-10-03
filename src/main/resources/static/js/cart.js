// Cart functionality
let cartItems = [];
let cartTotal = 0;

document.addEventListener('DOMContentLoaded', function() {
    loadCartItems();
});

function checkAuthStatus() {
    const token = localStorage.getItem('token');
    if (!token) return false;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const currentTime = Date.now() / 1000;
        return payload.exp > currentTime;
    } catch (error) {
        return false;
    }
}

async function loadCartItems() {
    try {
        // Load cart items from localStorage using utility function
        cartItems = window.app ? window.app.getCartFromStorage() : JSON.parse(localStorage.getItem('cart') || '[]');
        displayCartItems();
        updateCartSummary();
    } catch (error) {
        // Handle error gracefully - show empty cart
        cartItems = [];
        displayCartItems();
        updateCartSummary();
    }
}

function displayCartItems() {
    const cartItemsContainer = document.getElementById('cartItems');
    const emptyCart = document.getElementById('emptyCart');
    
    if (cartItems.length === 0) {
        cartItemsContainer.style.display = 'none';
        emptyCart.style.display = 'block';
        return;
    }
    
    cartItemsContainer.style.display = 'block';
    emptyCart.style.display = 'none';
    
    cartItemsContainer.innerHTML = cartItems.map(item => `
        <div class="cart-item" data-item-id="${item.id}">
            <div class="row align-items-center">
                <div class="col-2">
                    <img src="${item.product.imageUrl || '/images/default-product.jpg'}" 
                         alt="${item.product.name}" class="item-image">
                </div>
                <div class="col-4">
                    <h6 class="mb-1">${item.product.name}</h6>
                    <small class="text-muted">${item.product.category}</small>
                    <div class="text-success fw-bold">$${item.price}</div>
                </div>
                <div class="col-3">
                    <div class="quantity-controls">
                        <button class="btn btn-outline-secondary quantity-btn" 
                                onclick="updateQuantity(${item.id}, ${item.quantity - 1})">
                            <i class="fas fa-minus"></i>
                        </button>
                        <span class="mx-2 fw-bold">${item.quantity}</span>
                        <button class="btn btn-outline-secondary quantity-btn" 
                                onclick="updateQuantity(${item.id}, ${item.quantity + 1})">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                </div>
                <div class="col-2 text-end">
                    <div class="fw-bold text-success">$${(item.price * item.quantity).toFixed(2)}</div>
                </div>
                <div class="col-1 text-end">
                    <button class="btn btn-outline-danger btn-sm" 
                            onclick="removeFromCart(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function updateCartSummary() {
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    document.getElementById('totalItems').textContent = totalItems;
    document.getElementById('itemsTotal').textContent = `$${totalAmount.toFixed(2)}`;
    document.getElementById('cartTotal').textContent = `$${totalAmount.toFixed(2)}`;
    
    cartTotal = totalAmount;
}

async function updateQuantity(cartItemId, newQuantity) {
    if (newQuantity < 1) {
        removeFromCart(cartItemId);
        return;
    }
    
    try {
        // Update quantity in localStorage
        let cart = window.app ? window.app.getCartFromStorage() : JSON.parse(localStorage.getItem('cart') || '[]');
        const itemIndex = cart.findIndex(item => item.id == cartItemId);
        
        if (itemIndex > -1) {
            cart[itemIndex].quantity = newQuantity;
            if (window.app) {
                window.app.saveCartToStorage(cart);
            } else {
                localStorage.setItem('cart', JSON.stringify(cart));
            }
            
            await loadCartItems(); // Reload cart display
            if (window.app) window.app.updateCartBadge(); // Update badge
            showToast('Quantity updated', 'success');
        } else {
            showToast('Cart item not found', 'error');
        }
    } catch (error) {
        showToast('Failed to update quantity', 'error');
    }
}

async function removeFromCart(cartItemId) {
    if (!confirm('Are you sure you want to remove this item from your cart?')) {
        return;
    }
    
    try {
        // Remove item from localStorage
        let cart = window.app ? window.app.getCartFromStorage() : JSON.parse(localStorage.getItem('cart') || '[]');
        cart = cart.filter(item => item.id != cartItemId);
        
        if (window.app) {
            window.app.saveCartToStorage(cart);
            window.app.updateCartBadge(); // Update badge
        } else {
            localStorage.setItem('cart', JSON.stringify(cart));
        }
        
        await loadCartItems(); // Reload cart display
        showToast('Item removed from cart', 'success');
    } catch (error) {
        showToast('Failed to remove item', 'error');
    }
}

async function checkout() {
    // Use dummy address if no address provided
    let shippingAddress = document.getElementById('shippingAddress').value.trim();
    const paymentMethod = document.getElementById('paymentMethod').value || 'Credit Card';
    
    if (!shippingAddress) {
        shippingAddress = '123 Main Street, City, State 12345'; // Dummy address
        document.getElementById('shippingAddress').value = shippingAddress;
    }
    
    if (cartItems.length === 0) {
        showToast('Your cart is empty', 'warning');
        return;
    }
    
    try {
        // Calculate order total
        const orderTotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        
        // Create dummy order object for display
        const order = {
            id: 'ORD-' + Date.now(),
            date: new Date().toLocaleDateString(),
            items: cartItems.length,
            totalItems: totalItems,
            total: orderTotal,
            shippingAddress: shippingAddress,
            paymentMethod: paymentMethod,
            status: 'Processing'
        };
        
        // Store order in localStorage for order history (optional)
        let orders = JSON.parse(localStorage.getItem('orders') || '[]');
        orders.unshift(order); // Add to beginning of array
        localStorage.setItem('orders', JSON.stringify(orders));
        
        // Clear the cart after successful order
        if (window.app) {
            window.app.clearCartStorage();
        } else {
            localStorage.removeItem('cart');
        }
        
        // Reset cart display
        cartItems = [];
        displayCartItems();
        updateCartSummary();
        
        // Show success message with order details
        showToast(`Order placed successfully! Order ID: ${order.id}`, 'success');
        
        // Show order summary modal or redirect
        showOrderSuccess(order);
        
    } catch (error) {
        showToast('Failed to place order: ' + error.message, 'error');
    }
}

function showOrderSuccess(order) {
    // Create and show order success modal
    const modalHtml = `
        <div class="modal fade" id="orderSuccessModal" tabindex="-1" aria-hidden="true">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-success text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-check-circle me-2"></i>Order Placed Successfully!
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="text-center mb-3">
                            <i class="fas fa-box fa-3x text-success mb-3"></i>
                            <h4>Thank you for your order!</h4>
                        </div>
                        <div class="order-details">
                            <p><strong>Order ID:</strong> ${order.id}</p>
                            <p><strong>Date:</strong> ${order.date}</p>
                            <p><strong>Items:</strong> ${order.totalItems} items</p>
                            <p><strong>Total:</strong> $${order.total.toFixed(2)}</p>
                            <p><strong>Shipping Address:</strong> ${order.shippingAddress}</p>
                            <p><strong>Payment Method:</strong> ${order.paymentMethod}</p>
                            <p><strong>Status:</strong> <span class="badge bg-warning">${order.status}</span></p>
                        </div>
                        <div class="alert alert-info mt-3">
                            <i class="fas fa-info-circle me-2"></i>
                            Your order is being processed and will be shipped within 2-3 business days.
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        <button type="button" class="btn btn-primary" onclick="continueShopping()">Continue Shopping</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Add modal to page if it doesn't exist
    let existingModal = document.getElementById('orderSuccessModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Show the modal
    const modal = new bootstrap.Modal(document.getElementById('orderSuccessModal'));
    modal.show();
}

function continueShopping() {
    // Close modal and redirect to products page
    const modal = bootstrap.Modal.getInstance(document.getElementById('orderSuccessModal'));
    modal.hide();
    
    setTimeout(() => {
        window.location.href = '/products';
    }, 300);
}

function showToast(message, type = 'info') {
    // Create toast container if it doesn't exist
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
        toastContainer.style.zIndex = '9999';
        document.body.appendChild(toastContainer);
    }
    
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