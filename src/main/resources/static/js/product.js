// Product management functionality
document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuthStatus()) {
        // Show message and redirect option instead of forcing redirect
        const formContainer = document.querySelector('.form-container');
        if (formContainer) {
            formContainer.innerHTML = `
                <div class="text-center py-5">
                    <i class="fas fa-user-lock fa-3x text-muted mb-3"></i>
                    <h4>Please Login</h4>
                    <p class="text-muted">You need to be logged in to add products.</p>
                    <a href="/auth/login" class="btn btn-primary">Login Now</a>
                    <a href="/" class="btn btn-outline-secondary ms-2">Back to Home</a>
                </div>
            `;
        }
        return;
    }
    
    const productForm = document.getElementById('productForm');
    if (productForm) {
        productForm.addEventListener('submit', handleProductSubmit);
    }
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

async function handleProductSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const productData = {
        name: formData.get('name'),
        description: formData.get('description'),
        price: parseFloat(formData.get('price')),
        stockQuantity: parseInt(formData.get('stockQuantity')),
        category: formData.get('category'),
        imageUrl: formData.get('imageUrl') || null
    };
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalText = submitButton.innerHTML;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Adding Product...';
    submitButton.disabled = true;
    
    try {
        const response = await fetch('/api/products', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(productData)
        });
        
        if (response.ok) {
            const product = await response.json();
            showToast('Product added successfully!', 'success');
            
            // Reset form
            event.target.reset();
            document.getElementById('imagePreview').style.display = 'none';
            
            // Redirect after short delay
            setTimeout(() => {
                window.location.href = '/profile';
            }, 2000);
        } else {
            const error = await response.text();
            showToast(error, 'error');
        }
    } catch (error) {
        showToast('Failed to add product', 'error');
    } finally {
        submitButton.innerHTML = originalText;
        submitButton.disabled = false;
    }
}

function previewImage() {
    const imageUrl = document.getElementById('imageUrl').value;
    const imagePreview = document.getElementById('imagePreview');
    
    if (imageUrl) {
        imagePreview.src = imageUrl;
        imagePreview.style.display = 'block';
        
        // Handle image load error
        imagePreview.onerror = function() {
            this.style.display = 'none';
            showToast('Invalid image URL', 'warning');
        };
    } else {
        imagePreview.style.display = 'none';
    }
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