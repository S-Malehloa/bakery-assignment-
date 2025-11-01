let orders = [];
let currentView = 'overview';
let currentFilter = 'all';
let ordersChart = null;
let orderId = 1;

const API_BASE = window.location.protocol === 'file:' ? null : '/api';

document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
  setupEventListeners();
  loadOrders();
});

function initializeApp() {
  // Set default date
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('orderDate').value = today;
  
  // Load theme preference
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);
  
  // Initialize view
  switchView('overview');
}

function setupEventListeners() {
  // Navigation tabs
  document.querySelectorAll('.nav-item').forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(tab.dataset.view);
    });
  });
  
  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  
  // Form submission
  document.getElementById('orderForm').addEventListener('submit', handleOrderSubmit);
  
  // Search functionality
  document.getElementById('globalSearch').addEventListener('input', handleGlobalSearch);
  
  // Status filter
  document.getElementById('statusFilter').addEventListener('change', handleStatusFilter);
}

function switchView(viewName) {
  currentView = viewName;
  
  // Update navigation
  document.querySelectorAll('.nav-item').forEach(tab => {
    tab.classList.remove('active');
  });
  document.querySelector(`[data-view="${viewName}"]`).classList.add('active');
  
  // Update content
  document.querySelectorAll('.view-panel').forEach(section => {
    section.classList.remove('active');
  });
  document.getElementById(viewName).classList.add('active');
  
  // Refresh data for current view
  if (viewName === 'orders') {
    renderAllOrders();
  } else {
    renderDashboard(); // Default to dashboard for overview
  }
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
  updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
  const themeBtn = document.getElementById('themeToggle');
  const icon = theme === 'dark' 
    ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
    : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>';
  themeBtn.innerHTML = icon;
}

async function handleOrderSubmit(e) {
  e.preventDefault();
  
  const formData = {
    orderId: document.getElementById('orderId').value.trim(),
    customerName: document.getElementById('customerName').value.trim(),
    product: document.getElementById('product').value.trim(),
    quantity: parseInt(document.getElementById('quantity').value),
    orderDate: document.getElementById('orderDate').value,
    status: document.getElementById('status').value
  };
  
  // Validation
  if (!formData.customerName || !formData.product || !formData.orderDate || formData.quantity <= 0) {
    showToast('Please fill all required fields correctly!', 'error');
    return;
  }
  
  if (isNaN(formData.quantity) || formData.quantity <= 0) {
    showToast('Quantity must be a positive number!', 'error');
    return;
  }
  
  try {
    if (!API_BASE) {
      // Local storage mode
      const finalOrderId = formData.orderId ? parseInt(formData.orderId) : orderId++;
      const order = {
        id: finalOrderId,
        customerName: formData.customerName,
        product: formData.product,
        quantity: formData.quantity,
        orderDate: formData.orderDate,
        status: formData.status
      };
      
      orders.push(order);
      localStorage.setItem('bakeryOrders', JSON.stringify(orders));
      showToast(`Order #${order.id} created successfully!`, 'success');
    } else {
      // API mode
      const orderData = {
        customerName: formData.customerName,
        product: formData.product,
        quantity: formData.quantity,
        orderDate: formData.orderDate,
        status: formData.status
      };
      
      if (formData.orderId) {
        orderData.id = parseInt(formData.orderId);
      }
      
      const response = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });
      
      if (!response.ok) throw new Error('Failed to create order');
      
      const result = await response.json();
      showToast(`Order #${result.id} created successfully!`, 'success');
    }
    
    resetForm();
    loadOrders();
    
  } catch (error) {
    console.error('Error creating order:', error);
    showToast('Error creating order!', 'error');
  }
}

async function loadOrders() {
  try {
    if (!API_BASE) {
      // Local storage mode
      orders = JSON.parse(localStorage.getItem('bakeryOrders') || '[]');
      if (orders.length === 0) {
        orders = generateSampleData();
        localStorage.setItem('bakeryOrders', JSON.stringify(orders));
      }
    } else {
      // API mode
      const response = await fetch(`${API_BASE}/orders`);
      if (!response.ok) throw new Error('Failed to load orders');
      orders = await response.json();
    }
    renderDashboard();
    renderAllOrders();
    
  } catch (error) {
    console.error('Error loading orders:', error);
    showToast('Error loading orders!', 'error');
  }
}

function renderDashboard() {
  const pendingCount = orders.filter(o => o.status === 'Pending').length;
  const completedCount = orders.filter(o => o.status === 'Completed').length;
  const totalCount = orders.length;
  
  document.getElementById('pendingMetric').textContent = pendingCount;
  document.getElementById('completedMetric').textContent = completedCount;
  document.getElementById('totalMetric').textContent = totalCount;
  
  renderRecentActivity();
  renderWeeklyChart();
}

function renderRecentActivity() {
  const container = document.getElementById('recentActivity'); // This is now .activity-timeline
  const recentOrders = orders.slice(-6).reverse();
  
  if (recentOrders.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
        </svg>
        <h3>No Recent Orders</h3>
        <p>Create your first order to get started</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = recentOrders.map(order => {
    const icon = order.status === 'Completed' 
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/></svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>`;

    return `
      <div class="timeline-item">
        <div class="timeline-icon">
          ${icon}
        </div>
        <div class="timeline-content">
          <p class="timeline-title">
            <strong>${order.customerName}</strong> placed an order for ${order.quantity}x ${order.product}.
          </p>
          <p class="timeline-meta">
            Order #${order.id} &bull; 
            <span class="status-${order.status.toLowerCase()}">${order.status}</span>
          </p>
        </div>
      </div>
    `;
  }).join('');
}

function renderAllOrders() {
  const container = document.getElementById('ordersContainer');
  const filteredOrders = getFilteredOrders();
  
  if (filteredOrders.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/>
          <path d="m21 21-4.35-4.35"/>
        </svg>
        <h3>No Orders Found</h3>
        <p>Try adjusting your search or filter criteria</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = filteredOrders.map(order => createOrderCard(order)).join('');
}

function createOrderCard(order) {
  const formattedDate = new Date(order.orderDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  
  return `
    <div class="order-card">
      <div class="order-header">
        <div class="order-id">#${order.id}</div>
        <div class="order-status status-${order.status.toLowerCase()}">${order.status}</div>
      </div>
      <div class="order-details">
        <h4>${order.customerName}</h4>
        <div class="order-meta">
          <div class="order-meta-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 7h-9M14 3v4M6 21V7a4 4 0 0 1 4-4h4"/>
            </svg>
            ${order.product}
          </div>
          <div class="order-meta-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M7 10h10M7 14h5"/>
              <rect x="3" y="6" width="18" height="12" rx="2"/>
            </svg>
            Qty: ${order.quantity}
          </div>
        </div>
        <div class="order-meta">
          <div class="order-meta-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            ${formattedDate}
          </div>
        </div>
      </div>
      <div class="order-actions">
        <button class="action-button complete" onclick="markOrderCompleted(${order.id})" ${order.status === 'Completed' ? 'disabled' : ''}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20,6 9,17 4,12"/>
          </svg>
          ${order.status === 'Completed' ? 'Completed' : 'Complete'}
        </button>
        <button class="action-button delete" onclick="deleteOrder(${order.id})">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3,6 5,6 21,6"/>
            <path d="m19,6v14a2,2 0 0,1 -2,2H7a2,2 0 0,1 -2,-2V6m3,0V4a2,2 0 0,1 2,-2h4a2,2 0 0,1 2,2v2"/>
          </svg>
          Delete
        </button>
      </div>
    </div>
  `;
}

function getFilteredOrders() {
  let filtered = [...orders];
  
  // Apply status filter
  if (currentFilter !== 'all') {
    filtered = filtered.filter(order => order.status === currentFilter);
  }
  
  // Apply search filter
  const searchTerm = document.getElementById('globalSearch').value.toLowerCase();
  if (searchTerm) {
    filtered = filtered.filter(order =>
      order.customerName.toLowerCase().includes(searchTerm) ||
      order.product.toLowerCase().includes(searchTerm) ||
      order.id.toString().includes(searchTerm)
    );
  }
  
  return filtered.sort((a, b) => b.id - a.id);
}

function handleGlobalSearch() {
  if (currentView === 'orders') {
    renderAllOrders();
  }
}

function handleStatusFilter(e) {
  currentFilter = e.target.value;
  renderAllOrders();
}

async function markOrderCompleted(id) {
  try {
    if (!API_BASE) {
      // Local storage mode
      const order = orders.find(o => o.id === id);
      if (order && order.status !== 'Completed') {
        order.status = 'Completed';
        localStorage.setItem('bakeryOrders', JSON.stringify(orders));
        showToast(`Order #${id} marked as completed!`, 'success');
        renderDashboard();
        renderAllOrders();
      }
    } else {
      // API mode
      const response = await fetch(`${API_BASE}/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Completed' })
      });
      
      if (!response.ok) throw new Error('Failed to update order');
      
      showToast(`Order #${id} marked as completed!`, 'success');
      loadOrders();
    }
  } catch (error) {
    console.error('Error updating order:', error);
    showToast('Error updating order!', 'error');
  }
}

async function deleteOrder(id) {
  if (!confirm('Are you sure you want to delete this order?')) return;
  
  try {
    if (!API_BASE) {
      // Local storage mode
      orders = orders.filter(o => o.id !== id);
      localStorage.setItem('bakeryOrders', JSON.stringify(orders));
      showToast(`Order #${id} deleted successfully!`, 'success');
      renderDashboard();
      renderAllOrders();
    } else {
      // API mode
      const response = await fetch(`${API_BASE}/orders/${id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) throw new Error('Failed to delete order');
      
      showToast(`Order #${id} deleted successfully!`, 'success');
      loadOrders();
    }
  } catch (error) {
    console.error('Error deleting order:', error);
    showToast('Error deleting order!', 'error');
  }
}

function resetForm() {
  document.getElementById('orderForm').reset();
  document.getElementById('orderDate').value = new Date().toISOString().split('T')[0];
}

function showToast(message, type = 'success') {
  const container = document.getElementById('notificationContainer');
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  
  const icon = type === 'success' 
    ? '<svg class="notification-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20,6 9,17 4,12"/></svg>'
    : '<svg class="notification-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
  
  notification.innerHTML = `
    ${icon}
    <div class="notification-message">${message}</div>
  `;
  
  container.appendChild(notification);
  
  // Trigger animation
  setTimeout(() => notification.classList.add('show'), 100);
  
  // Auto remove
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

function renderWeeklyChart() {
  const ctx = document.getElementById('ordersChart').getContext('2d');
  
  // Prepare data for the last 7 days
  const labels = [];
  const data = [];
  const today = new Date();
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateString = date.toISOString().split('T')[0];
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    
    labels.push(dayName);
    
    const ordersOnDate = orders.filter(order => order.orderDate === dateString).length;
    data.push(ordersOnDate);
  }

  if (ordersChart) {
    ordersChart.destroy();
  }

  ordersChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Orders',
        data: data,
        backgroundColor: 'rgba(139, 92, 246, 0.6)',
        borderColor: 'rgba(139, 92, 246, 1)',
        borderWidth: 1,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1
          }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: { displayColors: false }
      }
    }
  });
}

function generateSampleData() {
  showToast('Welcome! Sample data has been loaded.', 'success');
  const sampleOrders = [
    { id: 1, customerName: 'Alice Johnson', product: 'Sourdough Loaf', quantity: 2, orderDate: getPastDate(1), status: 'Completed' },
    { id: 2, customerName: 'Bob Williams', product: 'Chocolate Croissant', quantity: 6, orderDate: getPastDate(2), status: 'Completed' },
    { id: 3, customerName: 'Charlie Brown', product: 'Blueberry Muffin', quantity: 4, orderDate: getPastDate(2), status: 'Pending' },
    { id: 4, customerName: 'Diana Miller', product: 'Custom Birthday Cake', quantity: 1, orderDate: getPastDate(4), status: 'Completed' },
    { id: 5, customerName: 'Ethan Davis', product: 'Baguette', quantity: 3, orderDate: getPastDate(5), status: 'Pending' },
  ];
  // Set the next orderId to be one higher than the max id in sample data
  orderId = Math.max(...sampleOrders.map(o => o.id)) + 1;
  return sampleOrders;
}

function getPastDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().split('T')[0];
}

// Global functions for onclick handlers
window.markOrderCompleted = markOrderCompleted;
window.deleteOrder = deleteOrder;
window.switchView = switchView;
window.resetForm = resetForm;