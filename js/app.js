// API Base URL
const API_BASE = 'http://localhost:3000/api';

// Global variables
let cart = [];
let currentDay = null;
let currentRecoveryDay = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadAllData();
    
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('sale-date').value = today;
    document.getElementById('salesman-date').value = today;
    document.getElementById('recovery-date').value = today;
    document.getElementById('customer-date').value = today;
    document.getElementById('supplier-date').value = today;
    document.getElementById('bank-date').value = today;
});

// API Helper Functions
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        alert('Error: ' + error.message);
        throw error;
    }
}

// Load all initial data
async function loadAllData() {
    try {
        await Promise.all([
            loadInventory(),
            loadCustomers(),
            loadSuppliers(),
            loadSupplierItems(),
            loadBankTransactions(),
            loadBankSummary()
        ]);
        
        setupSalesTab();
        setupSalesmanTab();
        setupRecoveryTab();
    } catch (error) {
        console.error('Failed to load initial data:', error);
    }
}

// Navigation function
function showSection(sectionId) {
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active-section');
    });
    
    document.getElementById(sectionId).classList.add('active-section');
    
    // Refresh content if needed
    if (sectionId === 'sales') {
        setupSalesTab();
    } else if (sectionId === 'salesman') {
        setupSalesmanTab();
    } else if (sectionId === 'recovery-person') {
        setupRecoveryTab();
    } else if (sectionId === 'inventory') {
        loadInventory();
        loadSupplierItems();
    } else if (sectionId === 'customers') {
        loadCustomers();
    } else if (sectionId === 'suppliers') {
        loadSuppliers();
    } else if (sectionId === 'bank-account') {
        loadBankTransactions();
        loadBankSummary();
    } else if (sectionId === 'reports') {
        // Load reports data
    }
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Inventory Management
function switchInventoryType() {
    const type = document.getElementById('inventory-type').value;
    
    if (type === 'retail') {
        document.getElementById('retail-inventory').style.display = 'block';
        document.getElementById('main-inventory').style.display = 'none';
    } else {
        document.getElementById('retail-inventory').style.display = 'none';
        document.getElementById('main-inventory').style.display = 'block';
    }
}

async function loadInventory() {
    try {
        const data = await apiCall('/inventory');
        const inventoryTable = document.getElementById('inventory-table').querySelector('tbody');
        inventoryTable.innerHTML = '';
        
        data.forEach((item) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.id}</td>
                <td>${item.name}</td>
                <td>${parseFloat(item.price).toFixed(2)}</td>
                <td>${item.quantity}</td>
                <td>${(parseFloat(item.price) * item.quantity).toFixed(2)}</td>
                <td>
                    <button onclick="editItem(${item.id})" class="action-btn edit-btn"><i class="fas fa-edit"></i></button>
                    <button onclick="deleteItem(${item.id})" class="action-btn delete-btn"><i class="fas fa-trash"></i></button>
                </td>
            `;
            inventoryTable.appendChild(row);
        });
        
        // Store for dropdowns
        storeDataLocally('inventoryData', data);
    } catch (error) {
        console.error('Failed to load inventory:', error);
    }
}

async function addNewItem() {
    const name = document.getElementById('item-name').value.trim();
    const price = parseFloat(document.getElementById('item-price').value);
    const quantity = parseInt(document.getElementById('item-quantity').value);

    if (!name || isNaN(price) || isNaN(quantity)) {
        alert('Please fill all fields with valid data');
        return;
    }

    try {
        await apiCall('/inventory', {
            method: 'POST',
            body: JSON.stringify({ name, price, quantity })
        });
        
        loadInventory();
        
        // Clear form
        document.getElementById('item-name').value = '';
        document.getElementById('item-price').value = '';
        document.getElementById('item-quantity').value = '';
        
        alert('Item added successfully!');
    } catch (error) {
        console.error('Failed to add item:', error);
    }
}

async function editItem(id) {
    try {
        const item = await apiCall(`/inventory/${id}`);
        const newName = prompt('Enter new name:', item.name);
        if (newName === null) return;

        const newPrice = parseFloat(prompt('Enter new price:', item.price));
        if (isNaN(newPrice)) {
            alert('Invalid price');
            return;
        }

        const newQty = parseInt(prompt('Enter new quantity:', item.quantity));
        if (isNaN(newQty)) {
            alert('Invalid quantity');
            return;
        }

        await apiCall(`/inventory/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ name: newName, price: newPrice, quantity: newQty })
        });

        loadInventory();
        alert('Item updated successfully!');
    } catch (error) {
        console.error('Failed to edit item:', error);
    }
}

async function deleteItem(id) {
    if (confirm('Are you sure you want to delete this item?')) {
        try {
            await apiCall(`/inventory/${id}`, { method: 'DELETE' });
            loadInventory();
            alert('Item deleted successfully!');
        } catch (error) {
            console.error('Failed to delete item:', error);
        }
    }
}

// Customer Management
async function loadCustomers() {
    try {
        const data = await apiCall('/customers');
        const customersTable = document.getElementById('customers-table').querySelector('tbody');
        customersTable.innerHTML = '';
        
        data.forEach((customer) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${customer.id}</td>
                <td>${customer.name}</td>
                <td>${customer.phone || 'N/A'}</td>
                <td>${customer.address || 'N/A'}</td>
                <td>${parseFloat(customer.balance).toFixed(2)}</td>
                <td>${customer.date || 'N/A'}</td>
                <td>
                    <button onclick="viewCustomerDetails(${customer.id})" class="action-btn details-btn"><i class="fas fa-info-circle"></i></button>
                    <button onclick="editCustomer(${customer.id})" class="action-btn edit-btn"><i class="fas fa-edit"></i></button>
                    <button onclick="deleteCustomer(${customer.id})" class="action-btn delete-btn"><i class="fas fa-trash"></i></button>
                    <button onclick="makePayment(${customer.id})" class="action-btn payment-btn"><i class="fas fa-money-bill"></i></button>
                </td>
            `;
            customersTable.appendChild(row);
        });
        
        // Store for dropdowns
        storeDataLocally('customersData', data);
        updateTransferDropdowns();
    } catch (error) {
        console.error('Failed to load customers:', error);
    }
}

async function addNewCustomer() {
    const name = document.getElementById('customer-name').value.trim();
    const phone = document.getElementById('customer-phone').value.trim();
    const address = document.getElementById('customer-address').value.trim();
    const date = document.getElementById('customer-date').value;
    const balance = parseFloat(document.getElementById('customer-balance').value) || 0;

    if (!name) {
        alert('Customer name is required');
        return;
    }

    try {
        await apiCall('/customers', {
            method: 'POST',
            body: JSON.stringify({ name, phone, address, date, balance })
        });
        
        loadCustomers();
        
        // Clear form
        document.getElementById('customer-name').value = '';
        document.getElementById('customer-phone').value = '';
        document.getElementById('customer-address').value = '';
        document.getElementById('customer-balance').value = '';
        
        alert('Customer added successfully!');
    } catch (error) {
        console.error('Failed to add customer:', error);
    }
}

async function viewCustomerDetails(id) {
    try {
        const customer = await apiCall(`/customers/${id}`);
        
        let detailsHtml = `
            <div class="customer-info">
                <div>
                    <p><strong>Name:</strong> ${customer.name}</p>
                    <p><strong>Phone:</strong> ${customer.phone || 'N/A'}</p>
                </div>
                <div>
                    <p><strong>Address:</strong> ${customer.address || 'N/A'}</p>
                    <p><strong>Date Added:</strong> ${customer.date || 'N/A'}</p>
                </div>
            </div>
            <div class="customer-summary">
                <h3>Account Summary</h3>
                <p><strong>Current Balance:</strong> ${parseFloat(customer.balance).toFixed(2)}</p>
            </div>
        `;
        
        if (customer.transactions && customer.transactions.length > 0) {
            detailsHtml += `
                <div class="customer-transactions">
                    <h3>Transaction History</h3>
                    <table class="transaction-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Description</th>
                                <th>Amount</th>
                                <th>Balance</th>
                                <th>Notes</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            customer.transactions.forEach(transaction => {
                const amountClass = transaction.amount > 0 ? 'text-danger' : 'text-success';
                detailsHtml += `
                    <tr>
                        <td>${new Date(transaction.date).toLocaleDateString()}</td>
                        <td>${transaction.description}</td>
                        <td class="${amountClass}">${transaction.amount > 0 ? '+' : ''}${parseFloat(transaction.amount).toFixed(2)}</td>
                        <td>${parseFloat(transaction.balance).toFixed(2)}</td>
                        <td>${transaction.notes || ''}</td>
                    </tr>
                `;
            });
            
            detailsHtml += `
                        </tbody>
                    </table>
                </div>
            `;
        } else {
            detailsHtml += '<p>No transactions recorded for this customer.</p>';
        }
        
        document.getElementById('customer-details-content').innerHTML = detailsHtml;
        document.getElementById('customer-details-modal').style.display = 'block';
    } catch (error) {
        console.error('Failed to load customer details:', error);
    }
}

async function editCustomer(id) {
    try {
        const customer = await apiCall(`/customers/${id}`);
        const newName = prompt('Enter new name:', customer.name);
        if (newName === null) return;

        const newPhone = prompt('Enter new phone:', customer.phone || '');
        const newAddress = prompt('Enter new address:', customer.address || '');
        const newDate = prompt('Enter new date:', customer.date || '');
        const newBalance = parseFloat(prompt('Enter new balance:', customer.balance || 0));

        await apiCall(`/customers/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ 
                name: newName, 
                phone: newPhone, 
                address: newAddress, 
                date: newDate, 
                balance: newBalance 
            })
        });

        loadCustomers();
        alert('Customer updated successfully!');
    } catch (error) {
        console.error('Failed to edit customer:', error);
    }
}

async function deleteCustomer(id) {
    if (confirm('Are you sure you want to delete this customer?')) {
        try {
            await apiCall(`/customers/${id}`, { method: 'DELETE' });
            loadCustomers();
            alert('Customer deleted successfully!');
        } catch (error) {
            console.error('Failed to delete customer:', error);
        }
    }
}

function makePayment(id) {
    document.getElementById('payment-modal').style.display = 'block';
    
    // Store customer ID for payment processing
    document.getElementById('payment-customer').value = id;
}

async function processPayment() {
    const customerId = document.getElementById('payment-customer').value;
    const amount = parseFloat(document.getElementById('payment-amount-input').value);
    const method = document.getElementById('payment-method-input').value;
    
    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid payment amount');
        return;
    }
    
    try {
        await apiCall(`/customers/${customerId}/payment`, {
            method: 'POST',
            body: JSON.stringify({ 
                amount, 
                method,
                description: `Payment received (${method})`
            })
        });
        
        loadCustomers();
        closeModal('payment-modal');
        document.getElementById('payment-amount-input').value = '';
        
        alert('Payment processed successfully!');
    } catch (error) {
        console.error('Failed to process payment:', error);
    }
}

// Supplier Management
async function loadSuppliers() {
    try {
        const data = await apiCall('/suppliers');
        const suppliersTable = document.getElementById('suppliers-table').querySelector('tbody');
        suppliersTable.innerHTML = '';
        
        data.forEach((supplier) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${supplier.id}</td>
                <td>${supplier.name}</td>
                <td>${supplier.contact || 'N/A'}</td>
                <td>${supplier.address || 'N/A'}</td>
                <td>${parseFloat(supplier.balance).toFixed(2)}</td>
                <td>${supplier.date || 'N/A'}</td>
                <td>
                    <button onclick="viewSupplierDetails(${supplier.id})" class="action-btn details-btn"><i class="fas fa-info-circle"></i></button>
                    <button onclick="editSupplier(${supplier.id})" class="action-btn edit-btn"><i class="fas fa-edit"></i></button>
                    <button onclick="deleteSupplier(${supplier.id})" class="action-btn delete-btn"><i class="fas fa-trash"></i></button>
                    <button onclick="makeSupplierPayment(${supplier.id})" class="action-btn payment-btn"><i class="fas fa-money-bill"></i></button>
                </td>
            `;
            suppliersTable.appendChild(row);
        });
        
        // Store for dropdowns
        storeDataLocally('suppliersData', data);
        updateSupplierDropdowns();
        updateTransferDropdowns();
    } catch (error) {
        console.error('Failed to load suppliers:', error);
    }
}

async function addNewSupplier() {
    const name = document.getElementById('supplier-name').value.trim();
    const contact = document.getElementById('supplier-contact').value.trim();
    const address = document.getElementById('supplier-address').value.trim();
    const date = document.getElementById('supplier-date').value;
    const balance = parseFloat(document.getElementById('supplier-balance').value) || 0;

    if (!name) {
        alert('Supplier name is required');
        return;
    }

    try {
        await apiCall('/suppliers', {
            method: 'POST',
            body: JSON.stringify({ name, contact, address, date, balance })
        });
        
        loadSuppliers();
        
        // Clear form
        document.getElementById('supplier-name').value = '';
        document.getElementById('supplier-contact').value = '';
        document.getElementById('supplier-address').value = '';
        document.getElementById('supplier-balance').value = '';
        
        alert('Supplier added successfully!');
    } catch (error) {
        console.error('Failed to add supplier:', error);
    }
}

async function editSupplier(id) {
    try {
        const supplier = await apiCall(`/suppliers/${id}`);
        const newName = prompt('Enter new name:', supplier.name);
        if (newName === null) return;

        const newContact = prompt('Enter new contact:', supplier.contact || '');
        const newAddress = prompt('Enter new address:', supplier.address || '');
        const newDate = prompt('Enter new date:', supplier.date || '');
        const newBalance = parseFloat(prompt('Enter new balance:', supplier.balance || 0));

        await apiCall(`/suppliers/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ 
                name: newName, 
                contact: newContact, 
                address: newAddress, 
                date: newDate, 
                balance: newBalance 
            })
        });

        loadSuppliers();
        alert('Supplier updated successfully!');
    } catch (error) {
        console.error('Failed to edit supplier:', error);
    }
}

async function deleteSupplier(id) {
    if (confirm('Are you sure you want to delete this supplier?')) {
        try {
            await apiCall(`/suppliers/${id}`, { method: 'DELETE' });
            loadSuppliers();
            alert('Supplier deleted successfully!');
        } catch (error) {
            console.error('Failed to delete supplier:', error);
        }
    }
}

function makeSupplierPayment(id) {
    document.getElementById('supplier-payment-modal').style.display = 'block';
    document.getElementById('supplier-payment-customer').value = id;
}

async function processSupplierPayment() {
    const supplierId = document.getElementById('supplier-payment-customer').value;
    const amount = parseFloat(document.getElementById('supplier-payment-amount-input').value);
    const method = document.getElementById('supplier-payment-method-input').value;
    
    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid payment amount');
        return;
    }
    
    try {
        await apiCall(`/suppliers/${supplierId}/payment`, {
            method: 'POST',
            body: JSON.stringify({ 
                amount, 
                method,
                description: `Payment made (${method})`
            })
        });
        
        loadSuppliers();
        closeModal('supplier-payment-modal');
        document.getElementById('supplier-payment-amount-input').value = '';
        
        alert('Supplier payment processed successfully!');
    } catch (error) {
        console.error('Failed to process supplier payment:', error);
    }
}

// Supplier Items Management
async function loadSupplierItems() {
    try {
        const data = await apiCall('/supplier-items');
        const supplierTable = document.getElementById('supplier-table').querySelector('tbody');
        supplierTable.innerHTML = '';
        
        if (data.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `<td colspan="9" style="text-align: center; padding: 20px;">No supplier items found. Add some items to see them here.</td>`;
            supplierTable.appendChild(row);
            return;
        }
        
        data.forEach((item) => {
            const totalWeight = item.quantity * item.weight_per_unit;
            const totalValue = item.price * item.quantity;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.id}</td>
                <td>${item.supplier_name || 'N/A'}</td>
                <td>${item.item_name || 'N/A'}</td>
                <td>${item.price ? item.price.toFixed(2) : '0.00'}</td>
                <td>${item.quantity || 0}</td>
                <td>${item.weight_per_unit ? item.weight_per_unit.toFixed(2) : '0.00'}</td>
                <td>${totalWeight.toFixed(2)}</td>
                <td>${totalValue.toFixed(2)}</td>
                <td>
                    <button onclick="deleteSupplierItem(${item.id})" class="action-btn delete-btn">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            supplierTable.appendChild(row);
        });
        
        // Store for dropdowns
        storeDataLocally('supplierItemsData', data);
        updateTransferDropdowns();
    } catch (error) {
        console.error('Failed to load supplier items:', error);
    }
}

async function addSupplierItem() {
    const supplierName = document.getElementById('supplier-stock').value;
    const itemName = document.getElementById('supplier-item').value.trim();
    const quantity = parseInt(document.getElementById('supplier-quantity').value);
    const price = parseFloat(document.getElementById('supplier-price').value);
    const weightPerUnit = parseFloat(document.getElementById('supplier-weight').value);

    if (!supplierName || !itemName || isNaN(quantity) || isNaN(price) || isNaN(weightPerUnit)) {
        alert('Please fill all fields with valid data');
        return;
    }

    try {
        await apiCall('/supplier-items', {
            method: 'POST',
            body: JSON.stringify({ 
                supplier_name: supplierName, 
                item_name: itemName, 
                quantity, 
                price,
                weight_per_unit: weightPerUnit
            })
        });
        
        loadSupplierItems();
        
        // Clear form
        document.getElementById('supplier-item').value = '';
        document.getElementById('supplier-quantity').value = '';
        document.getElementById('supplier-price').value = '';
        document.getElementById('supplier-weight').value = '';
        
        alert('Supplier item added successfully!');
    } catch (error) {
        console.error('Failed to add supplier item:', error);
    }
}

async function deleteSupplierItem(id) {
    if (confirm('Are you sure you want to delete this supplier item?')) {
        try {
            await apiCall(`/supplier-items/${id}`, { method: 'DELETE' });
            loadSupplierItems();
            alert('Supplier item deleted successfully!');
        } catch (error) {
            console.error('Failed to delete supplier item:', error);
        }
    }
}

// Update dropdown functions
function updateSupplierDropdowns() {
    const supplierStockSelect = document.getElementById('supplier-stock');
    const transferSupplierSelect = document.getElementById('transfer-supplier');
    
    // Clear existing options
    supplierStockSelect.innerHTML = '<option value="">Select Supplier</option>';
    transferSupplierSelect.innerHTML = '<option value="">Select Supplier</option>';
    
    // Load suppliers from localStorage
    const suppliers = JSON.parse(localStorage.getItem('suppliersData') || '[]');
    suppliers.forEach(supplier => {
        const option1 = document.createElement('option');
        option1.value = supplier.name;
        option1.textContent = supplier.name;
        supplierStockSelect.appendChild(option1);
        
        const option2 = document.createElement('option');
        option2.value = supplier.name;
        option2.textContent = supplier.name;
        transferSupplierSelect.appendChild(option2);
    });
}

function updateTransferDropdowns() {
    const supplierSelect = document.getElementById('transfer-supplier');
    const itemSelect = document.getElementById('transfer-item');
    const customerSelect = document.getElementById('transfer-customer');
    
    // Update customer dropdown
    customerSelect.innerHTML = '<option value="">Select Customer</option>';
    const customers = JSON.parse(localStorage.getItem('customersData') || '[]');
    customers.forEach((customer) => {
        const option = document.createElement('option');
        option.value = customer.id;
        option.textContent = `${customer.name} (${customer.phone || 'No phone'})`;
        customerSelect.appendChild(option);
    });
    
    // Update supplier dropdown
    supplierSelect.innerHTML = '<option value="">Select Supplier</option>';
    const suppliers = JSON.parse(localStorage.getItem('suppliersData') || '[]');
    suppliers.forEach(supplier => {
        const option = document.createElement('option');
        option.value = supplier.name;
        option.textContent = supplier.name;
        supplierSelect.appendChild(option);
    });
    
    // Clear items dropdown initially
    itemSelect.innerHTML = '<option value="">Select Item</option>';
    
    // Add event listener for supplier change
    supplierSelect.addEventListener('change', function() {
        const selectedSupplier = this.value;
        itemSelect.innerHTML = '<option value="">Select Item</option>';
        
        if (selectedSupplier) {
            const supplierItems = JSON.parse(localStorage.getItem('supplierItemsData') || '[]');
            const supplierItemsList = supplierItems.filter(item => item.supplier_name === selectedSupplier);
            
            supplierItemsList.forEach(item => {
                const option = document.createElement('option');
                option.value = item.item_name;
                option.textContent = `${item.item_name} (${item.quantity} available, ${item.weight_per_unit} weight/unit)`;
                option.dataset.quantity = item.quantity;
                option.dataset.price = item.price;
                option.dataset.weight = item.weight_per_unit;
                itemSelect.appendChild(option);
            });
        }
    });
}

function toggleTransferCustomer() {
    const transferType = document.getElementById('transfer-type').value;
    const customerSelect = document.getElementById('transfer-customer');
    
    if (transferType === 'retailer') {
        customerSelect.disabled = true;
        customerSelect.value = '';
    } else {
        customerSelect.disabled = false;
    }
}

async function transferStockToCustomer() {
    const supplier = document.getElementById('transfer-supplier').value;
    const itemName = document.getElementById('transfer-item').value;
    const transferType = document.getElementById('transfer-type').value;
    const customerId = transferType === 'customer' ? document.getElementById('transfer-customer').value : null;
    const quantity = parseInt(document.getElementById('transfer-quantity').value);
    const price = parseFloat(document.getElementById('transfer-price').value);
    const weightPerBag = parseFloat(document.getElementById('transfer-weight').value);
    const notes = document.getElementById('transfer-notes').value.trim();

    // Validation
    if (!supplier || !itemName || isNaN(quantity) || quantity <= 0 || isNaN(price) || price <= 0 || isNaN(weightPerBag) || weightPerBag <= 0) {
        alert('Please fill all fields with valid data');
        return;
    }

    if (transferType === 'customer' && !customerId) {
        alert('Please select a customer for customer transfer');
        return;
    }

    try {
        await apiCall('/stock-transfer', {
            method: 'POST',
            body: JSON.stringify({
                supplier,
                item_name: itemName,
                transfer_type: transferType,
                customer_id: customerId,
                quantity,
                price,
                weight_per_bag: weightPerBag,
                notes
            })
        });

        // Clear form
        document.getElementById('transfer-quantity').value = '';
        document.getElementById('transfer-price').value = '';
        document.getElementById('transfer-weight').value = '';
        document.getElementById('transfer-notes').value = '';

        alert('Stock transferred successfully!');
        
        // Reload data
        loadSupplierItems();
        loadInventory();
        if (customerId) {
            loadCustomers();
        }
    } catch (error) {
        console.error('Failed to transfer stock:', error);
    }
}

// Sales Management
function setupSalesTab() {
    // Populate customer dropdown
    const saleCustomerSelect = document.getElementById('sale-customer');
    saleCustomerSelect.innerHTML = '<option value="">Select Customer</option>';
    
    const customers = JSON.parse(localStorage.getItem('customersData') || '[]');
    customers.forEach((customer) => {
        const option = document.createElement('option');
        option.value = customer.id;
        option.textContent = `${customer.name} (${customer.phone || 'No phone'})`;
        saleCustomerSelect.appendChild(option);
    });

    // Populate item dropdown
    const saleItemSelect = document.getElementById('sale-item');
    saleItemSelect.innerHTML = '<option value="">Select Item</option>';
    
    const inventory = JSON.parse(localStorage.getItem('inventoryData') || '[]');
    inventory.forEach((item) => {
        if (item.quantity > 0) {
            const option = document.createElement('option');
            option.value = item.id;
            option.textContent = `${item.name} (${item.quantity} available)`;
            option.dataset.price = item.price;
            saleItemSelect.appendChild(option);
        }
    });

    // Update cart total when payment amount changes
    document.getElementById('payment-amount').addEventListener('input', updateCartBalance);
    
    // Load empty cart
    updateCart();
}

function updateSalePrice() {
    const itemId = document.getElementById('sale-item').value;
    if (itemId && itemId !== "") {
        const inventory = JSON.parse(localStorage.getItem('inventoryData') || '[]');
        const item = inventory.find(i => i.id == itemId);
        if (item) {
            document.getElementById('sale-price').value = parseFloat(item.price).toFixed(2);
        }
    }
}

function updateCartBalance() {
    const paymentAmount = parseFloat(document.getElementById('payment-amount').value) || 0;
    const total = parseFloat(document.getElementById('cart-total').textContent);
    document.getElementById('cart-balance').textContent = (total - paymentAmount).toFixed(2);
}

function addToCart() {
    const itemId = parseInt(document.getElementById('sale-item').value);
    const quantity = parseInt(document.getElementById('sale-quantity').value);
    const price = parseFloat(document.getElementById('sale-price').value);

    if (isNaN(itemId)) {
        alert('Please select an item');
        return;
    }

    if (isNaN(quantity) || quantity < 1) {
        alert('Please enter a valid quantity');
        return;
    }

    if (isNaN(price) || price <= 0) {
        alert('Please enter a valid price');
        return;
    }

    const inventory = JSON.parse(localStorage.getItem('inventoryData') || '[]');
    const item = inventory.find(i => i.id == itemId);
    
    if (!item) {
        alert('Item not found');
        return;
    }
    
    if (quantity > item.quantity) {
        alert(`Only ${item.quantity} available in stock`);
        return;
    }

    // Check if item already in cart
    const existingItemIndex = cart.findIndex(cartItem => cartItem.itemId === itemId);
    
    if (existingItemIndex !== -1) {
        // Update quantity if already in cart
        const newQty = cart[existingItemIndex].quantity + quantity;
        
        if (newQty > item.quantity) {
            alert(`Cannot add more than available stock (${item.quantity})`);
            return;
        }
        
        cart[existingItemIndex].quantity = newQty;
        cart[existingItemIndex].price = price;
    } else {
        // Add new item to cart
        cart.push({
            itemId,
            itemName: item.name,
            quantity,
            price
        });
    }

    updateCart();
    document.getElementById('sale-quantity').value = 1;
}

function updateCart() {
    const cartTable = document.getElementById('cart-table').querySelector('tbody');
    cartTable.innerHTML = '';
    let total = 0;

    cart.forEach((cartItem, index) => {
        const itemTotal = cartItem.quantity * cartItem.price;
        total += itemTotal;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${cartItem.itemName}</td>
            <td>${cartItem.price.toFixed(2)}</td>
            <td>${cartItem.quantity}</td>
            <td>${itemTotal.toFixed(2)}</td>
            <td><button onclick="removeFromCart(${index})" class="action-btn delete-btn"><i class="fas fa-trash"></i></button></td>
        `;
        cartTable.appendChild(row);
    });

    document.getElementById('cart-total').textContent = total.toFixed(2);
    updateCartBalance();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCart();
}

async function completeSale() {
    if (cart.length === 0) {
        alert('Cart is empty');
        return;
    }

    const saleDate = document.getElementById('sale-date').value || new Date().toISOString().split('T')[0];
    const customerId = document.getElementById('sale-customer').value ? 
        parseInt(document.getElementById('sale-customer').value) : null;
    const paymentAmount = parseFloat(document.getElementById('payment-amount').value) || 0;
    const paymentMethod = document.getElementById('payment-method').value;
    const total = parseFloat(document.getElementById('cart-total').textContent);
    const balance = total - paymentAmount;

    // Check if customer is selected for credit sales
    if (balance > 0 && customerId === null) {
        alert('Please select a customer for credit sales');
        return;
    }

    try {
        await apiCall('/sales', {
            method: 'POST',
            body: JSON.stringify({
                date: saleDate,
                customer_id: customerId,
                items: cart,
                total,
                payment_amount: paymentAmount,
                payment_method: paymentMethod,
                balance
            })
        });

        // Generate and show bill
        generateBill({
            date: saleDate,
            customer_id: customerId,
            items: cart,
            total,
            payment_amount: paymentAmount,
            balance
        });

        // Reset cart and form
        cart = [];
        updateCart();
        document.getElementById('payment-amount').value = '';
        document.getElementById('sale-customer').value = '';
        document.getElementById('payment-method').value = 'cash';

        // Reload data
        loadInventory();
        if (customerId) {
            loadCustomers();
        }
        // Reload salesman data to reflect the sale
        loadSalesmanDay(saleDate);

        alert('Sale completed successfully!');
    } catch (error) {
        console.error('Failed to complete sale:', error);
    }
}

function generateBill(sale) {
    // Set invoice details
    document.getElementById('invoice-number').textContent = `INV-${new Date().getTime()}`;
    document.getElementById('invoice-date').textContent = sale.date;
    
    // Set customer details if available
    if (sale.customer_id !== null) {
        const customers = JSON.parse(localStorage.getItem('customersData') || '[]');
        const customer = customers.find(c => c.id == sale.customer_id);
        if (customer) {
            document.getElementById('bill-customer-name').textContent = customer.name;
            document.getElementById('bill-customer-phone').textContent = customer.phone || 'N/A';
            document.getElementById('bill-customer-address').textContent = customer.address || 'N/A';
        }
    } else {
        document.getElementById('bill-customer-name').textContent = 'Walk-in Customer';
        document.getElementById('bill-customer-phone').textContent = 'N/A';
        document.getElementById('bill-customer-address').textContent = 'N/A';
    }
    
    // Add items to bill
    const billItems = document.getElementById('bill-items');
    billItems.innerHTML = '';
    
    sale.items.forEach(item => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.itemName}</td>
            <td>${item.price.toFixed(2)}</td>
            <td>${item.quantity}</td>
            <td>${(item.price * item.quantity).toFixed(2)}</td>
        `;
        billItems.appendChild(row);
    });
    
    // Set totals
    document.getElementById('bill-subtotal').textContent = sale.total.toFixed(2);
    document.getElementById('bill-paid').textContent = sale.payment_amount.toFixed(2);
    document.getElementById('bill-balance').textContent = sale.balance.toFixed(2);
    
    // Show modal
    document.getElementById('bill-modal').style.display = 'block';
}

function printBill() {
    window.print();
}

function downloadBill() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    html2canvas(document.querySelector('.bill-content')).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 210;
        const pageHeight = 295;
        const imgHeight = canvas.height * imgWidth / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        
        doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            doc.addPage();
            doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
        
        doc.save(`invoice_${document.getElementById('invoice-number').textContent}.pdf`);
    });
}

// Salesman Management
function setupSalesmanTab() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('salesman-date').value = today;
    // Load current day data
    loadSalesmanDay(today);
}

async function loadSalesmanDay(date) {
    try {
        const day = await apiCall(`/salesman/days/${date}`);
        if (day) {
            currentDay = day;
            updateSalesmanSummary();
        } else {
            currentDay = null;
            resetSalesmanSummary();
        }
    } catch (error) {
        console.error('Failed to load salesman day:', error);
        currentDay = null;
        resetSalesmanSummary();
    }
}

async function startNewDay() {
    const date = document.getElementById('salesman-date').value;
    
    if (!date) {
        alert('Please select a date');
        return;
    }
    
    try {
        await apiCall('/salesman/days', {
            method: 'POST',
            body: JSON.stringify({ date })
        });
        
        loadSalesmanDay(date);
        alert('New day started successfully');
    } catch (error) {
        console.error('Failed to start new day:', error);
    }
}

function updateSalesmanSummary() {
    if (!currentDay) {
        resetSalesmanSummary();
        return;
    }
    
    document.getElementById('current-day-date').textContent = currentDay.date;
    
    const totalSales = currentDay.sales ? currentDay.sales.reduce((sum, sale) => sum + parseFloat(sale.amount), 0) : 0;
    const totalExpenses = currentDay.expenses ? currentDay.expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0) : 0;
    const totalCashPayments = currentDay.cash_payments ? currentDay.cash_payments.reduce((sum, payment) => sum + parseFloat(payment.amount), 0) : 0;
    const totalBankTransfers = currentDay.bank_transfers ? currentDay.bank_transfers.reduce((sum, transfer) => sum + parseFloat(transfer.amount), 0) : 0;
    const remainingAmount = totalSales - totalExpenses - totalCashPayments - totalBankTransfers;
    
    document.getElementById('total-sales').textContent = totalSales.toFixed(2);
    document.getElementById('total-expenses').textContent = totalExpenses.toFixed(2);
    document.getElementById('total-cash-payments').textContent = totalCashPayments.toFixed(2);
    document.getElementById('amount-to-bank').textContent = totalBankTransfers.toFixed(2);
    document.getElementById('remaining-amount').textContent = remainingAmount.toFixed(2);
    
    // Update expenses table
    const expensesTable = document.getElementById('expenses-table').querySelector('tbody');
    expensesTable.innerHTML = '';
    
    if (currentDay.expenses && currentDay.expenses.length > 0) {
        currentDay.expenses.forEach((expense) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${expense.description}</td>
                <td>${parseFloat(expense.amount).toFixed(2)}</td>
                <td>${expense.time}</td>
                <td><button onclick="deleteExpense(${expense.id})" class="action-btn delete-btn"><i class="fas fa-trash"></i></button></td>
            `;
            expensesTable.appendChild(row);
        });
    } else {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="4" style="text-align: center;">No expenses recorded</td>`;
        expensesTable.appendChild(row);
    }
}

function resetSalesmanSummary() {
    document.getElementById('current-day-date').textContent = '-';
    document.getElementById('total-sales').textContent = '0.00';
    document.getElementById('total-expenses').textContent = '0.00';
    document.getElementById('total-cash-payments').textContent = '0.00';
    document.getElementById('amount-to-bank').textContent = '0.00';
    document.getElementById('remaining-amount').textContent = '0.00';
    
    const expensesTable = document.getElementById('expenses-table').querySelector('tbody');
    expensesTable.innerHTML = '<tr><td colspan="4" style="text-align: center;">No expenses recorded</td></tr>';
}

async function addExpense() {
    const description = document.getElementById('expense-description').value.trim();
    const amount = parseFloat(document.getElementById('expense-amount').value);
    
    if (!description || isNaN(amount) || amount <= 0) {
        alert('Please enter valid description and amount');
        return;
    }
    
    if (!currentDay) {
        alert('Please start a new day first');
        return;
    }
    
    try {
        await apiCall(`/salesman/days/${currentDay.id}/expenses`, {
            method: 'POST',
            body: JSON.stringify({
                description,
                amount,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadSalesmanDay(currentDay.date);
        
        // Clear form
        document.getElementById('expense-description').value = '';
        document.getElementById('expense-amount').value = '';
        
        alert('Expense added successfully!');
    } catch (error) {
        console.error('Failed to add expense:', error);
    }
}

async function addManualSale() {
    const amount = parseFloat(document.getElementById('manual-sale-amount').value);
    
    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid sale amount');
        return;
    }
    
    if (!currentDay) {
        alert('Please start a new day first');
        return;
    }
    
    try {
        await apiCall(`/salesman/days/${currentDay.id}/sales`, {
            method: 'POST',
            body: JSON.stringify({
                amount,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadSalesmanDay(currentDay.date);
        document.getElementById('manual-sale-amount').value = '';
        
        alert('Manual sale added successfully!');
    } catch (error) {
        console.error('Failed to add manual sale:', error);
    }
}

async function addCashPayment() {
    const amount = parseFloat(document.getElementById('cash-payment-amount').value);
    
    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid cash payment amount');
        return;
    }
    
    if (!currentDay) {
        alert('Please start a new day first');
        return;
    }
    
    try {
        await apiCall(`/salesman/days/${currentDay.id}/cash-payments`, {
            method: 'POST',
            body: JSON.stringify({
                amount,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadSalesmanDay(currentDay.date);
        document.getElementById('cash-payment-amount').value = '';
        
        alert('Cash payment added successfully!');
    } catch (error) {
        console.error('Failed to add cash payment:', error);
    }
}

async function sendToBank() {
    const amount = parseFloat(document.getElementById('bank-amount').value);
    
    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid amount');
        return;
    }
    
    if (!currentDay) {
        alert('Please start a new day first');
        return;
    }
    
    const totalSales = currentDay.sales ? currentDay.sales.reduce((sum, sale) => sum + parseFloat(sale.amount), 0) : 0;
    const totalExpenses = currentDay.expenses ? currentDay.expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0) : 0;
    const totalCashPayments = currentDay.cash_payments ? currentDay.cash_payments.reduce((sum, payment) => sum + parseFloat(payment.amount), 0) : 0;
    const totalBankTransfers = currentDay.bank_transfers ? currentDay.bank_transfers.reduce((sum, transfer) => sum + parseFloat(transfer.amount), 0) : 0;
    const availableAmount = totalSales - totalExpenses - totalCashPayments - totalBankTransfers;
    
    if (amount > availableAmount) {
        alert(`Only ${availableAmount.toFixed(2)} available to send to bank`);
        return;
    }
    
    try {
        await apiCall(`/salesman/days/${currentDay.id}/bank-transfers`, {
            method: 'POST',
            body: JSON.stringify({
                amount,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadSalesmanDay(currentDay.date);
        loadBankTransactions();
        loadBankSummary();
        document.getElementById('bank-amount').value = '';
        
        alert('Amount sent to bank successfully!');
    } catch (error) {
        console.error('Failed to send to bank:', error);
        alert('Error sending to bank: ' + error.message);
    }
}

async function deleteExpense(expenseId) {
    if (confirm('Are you sure you want to delete this expense?')) {
        try {
            await apiCall(`/salesman/expenses/${expenseId}`, { method: 'DELETE' });
            loadSalesmanDay(currentDay.date);
            alert('Expense deleted successfully!');
        } catch (error) {
            console.error('Failed to delete expense:', error);
        }
    }
}

// Recovery Person Management
function setupRecoveryTab() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('recovery-date').value = today;
    // Load current recovery day data
    loadRecoveryDay(today);
    populateRecoveryDropdowns();
}

async function loadRecoveryDay(date) {
    try {
        const day = await apiCall(`/recovery/days/${date}`);
        if (day) {
            currentRecoveryDay = day;
            updateRecoverySummary();
        } else {
            currentRecoveryDay = null;
            resetRecoverySummary();
        }
    } catch (error) {
        console.error('Failed to load recovery day:', error);
        currentRecoveryDay = null;
        resetRecoverySummary();
    }
}

async function startRecoveryDay() {
    const date = document.getElementById('recovery-date').value;
    
    if (!date) {
        alert('Please select a date');
        return;
    }
    
    try {
        await apiCall('/recovery/days', {
            method: 'POST',
            body: JSON.stringify({ date })
        });
        
        loadRecoveryDay(date);
        alert('Recovery day started successfully');
    } catch (error) {
        console.error('Failed to start recovery day:', error);
    }
}

function populateRecoveryDropdowns() {
    // Populate customer dropdown
    const recoveryCustomerSelect = document.getElementById('recovery-customer');
    recoveryCustomerSelect.innerHTML = '<option value="">Select Customer</option>';
    
    const customers = JSON.parse(localStorage.getItem('customersData') || '[]');
    customers.forEach((customer) => {
        if (parseFloat(customer.balance) > 0) {
            const option = document.createElement('option');
            option.value = customer.id;
            option.textContent = `${customer.name} (Balance: ${parseFloat(customer.balance).toFixed(2)})`;
            recoveryCustomerSelect.appendChild(option);
        }
    });
    
    // Populate supplier dropdown
    const supplierPaymentSelect = document.getElementById('supplier-payment');
    supplierPaymentSelect.innerHTML = '<option value="">Select Supplier</option>';
    
    const suppliers = JSON.parse(localStorage.getItem('suppliersData') || '[]');
    suppliers.forEach(supplier => {
        const option = document.createElement('option');
        option.value = supplier.name;
        option.textContent = supplier.name;
        supplierPaymentSelect.appendChild(option);
    });
}

async function addRecovery() {
    const customerId = parseInt(document.getElementById('recovery-customer').value);
    const amount = parseFloat(document.getElementById('recovery-amount').value);
    
    if (isNaN(customerId) || isNaN(amount) || amount <= 0) {
        alert('Please select a customer and enter a valid amount');
        return;
    }
    
    if (!currentRecoveryDay) {
        alert('Please start a recovery day first');
        return;
    }
    
    try {
        const customer = await apiCall(`/customers/${customerId}`);
        
        if (amount > parseFloat(customer.balance)) {
            alert(`Amount cannot exceed customer balance (${parseFloat(customer.balance).toFixed(2)})`);
            return;
        }
        
        await apiCall(`/recovery/days/${currentRecoveryDay.id}/recoveries`, {
            method: 'POST',
            body: JSON.stringify({
                customer_id: customerId,
                amount,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadRecoveryDay(currentRecoveryDay.date);
        populateRecoveryDropdowns();
        document.getElementById('recovery-amount').value = '';
        
        alert('Recovery added successfully!');
    } catch (error) {
        console.error('Failed to add recovery:', error);
    }
}

async function addSupplierPayment() {
    const supplier = document.getElementById('supplier-payment').value;
    const amount = parseFloat(document.getElementById('supplier-payment-amount').value);
    const account = document.getElementById('payment-account').value;
    
    if (!supplier || isNaN(amount) || amount <= 0) {
        alert('Please select a supplier and enter a valid amount');
        return;
    }
    
    if (!currentRecoveryDay) {
        alert('Please start a recovery day first');
        return;
    }
    
    try {
        await apiCall(`/recovery/days/${currentRecoveryDay.id}/supplier-payments`, {
            method: 'POST',
            body: JSON.stringify({
                supplier_name: supplier,
                amount,
                account,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadRecoveryDay(currentRecoveryDay.date);
        document.getElementById('supplier-payment-amount').value = '';
        
        alert('Supplier payment added successfully!');
    } catch (error) {
        console.error('Failed to add supplier payment:', error);
    }
}

async function addRecoveryExpense() {
    const description = document.getElementById('recovery-expense-description').value.trim();
    const amount = parseFloat(document.getElementById('recovery-expense-amount').value);
    
    if (!description || isNaN(amount) || amount <= 0) {
        alert('Please enter valid description and amount');
        return;
    }
    
    if (!currentRecoveryDay) {
        alert('Please start a recovery day first');
        return;
    }
    
    try {
        await apiCall(`/recovery/days/${currentRecoveryDay.id}/expenses`, {
            method: 'POST',
            body: JSON.stringify({
                description,
                amount,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadRecoveryDay(currentRecoveryDay.date);
        document.getElementById('recovery-expense-description').value = '';
        document.getElementById('recovery-expense-amount').value = '';
        
        alert('Recovery expense added successfully!');
    } catch (error) {
        console.error('Failed to add recovery expense:', error);
    }
}

async function sendRecoveryToBank() {
    const amount = parseFloat(document.getElementById('recovery-bank-amount').value);
    
    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid amount');
        return;
    }
    
    if (!currentRecoveryDay) {
        alert('Please start a recovery day first');
        return;
    }
    
    const totalRecovered = currentRecoveryDay.recoveries ? currentRecoveryDay.recoveries.reduce((sum, r) => sum + parseFloat(r.amount), 0) : 0;
    const totalPaid = currentRecoveryDay.supplier_payments ? currentRecoveryDay.supplier_payments.reduce((sum, p) => sum + parseFloat(p.amount), 0) : 0;
    const totalExpenses = currentRecoveryDay.expenses ? currentRecoveryDay.expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0) : 0;
    const totalBankTransfers = currentRecoveryDay.bank_transfers ? currentRecoveryDay.bank_transfers.reduce((sum, transfer) => sum + parseFloat(transfer.amount), 0) : 0;
    const availableAmount = totalRecovered - totalPaid - totalExpenses - totalBankTransfers;
    
    if (amount > availableAmount) {
        alert(`Only ${availableAmount.toFixed(2)} available to send to bank`);
        return;
    }
    
    try {
        await apiCall(`/recovery/days/${currentRecoveryDay.id}/bank-transfers`, {
            method: 'POST',
            body: JSON.stringify({
                amount,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadRecoveryDay(currentRecoveryDay.date);
        loadBankTransactions();
        loadBankSummary();
        document.getElementById('recovery-bank-amount').value = '';
        
        alert('Amount sent to bank successfully!');
    } catch (error) {
        console.error('Failed to send recovery to bank:', error);
        alert('Error sending to bank: ' + error.message);
    }
}

function updateRecoverySummary() {
    if (!currentRecoveryDay) {
        resetRecoverySummary();
        return;
    }
    
    const totalRecovered = currentRecoveryDay.recoveries ? currentRecoveryDay.recoveries.reduce((sum, r) => sum + parseFloat(r.amount), 0) : 0;
    const totalPaid = currentRecoveryDay.supplier_payments ? currentRecoveryDay.supplier_payments.reduce((sum, p) => sum + parseFloat(p.amount), 0) : 0;
    const totalExpenses = currentRecoveryDay.expenses ? currentRecoveryDay.expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0) : 0;
    const totalBankTransfers = currentRecoveryDay.bank_transfers ? currentRecoveryDay.bank_transfers.reduce((sum, transfer) => sum + parseFloat(transfer.amount), 0) : 0;
    const remaining = totalRecovered - totalPaid - totalExpenses - totalBankTransfers;
    
    document.getElementById('total-recovered').textContent = totalRecovered.toFixed(2);
    document.getElementById('total-paid-suppliers').textContent = totalPaid.toFixed(2);
    document.getElementById('total-recovery-expenses').textContent = totalExpenses.toFixed(2);
    document.getElementById('recovery-remaining').textContent = remaining.toFixed(2);
    
    // Update recoveries table
    const recoveriesTable = document.getElementById('recoveries-table').querySelector('tbody');
    recoveriesTable.innerHTML = '';
    
    if (currentRecoveryDay.recoveries && currentRecoveryDay.recoveries.length > 0) {
        currentRecoveryDay.recoveries.forEach((recovery) => {
            const customers = JSON.parse(localStorage.getItem('customersData') || '[]');
            const customer = customers.find(c => c.id == recovery.customer_id);
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${customer ? customer.name : 'Unknown'}</td>
                <td>${parseFloat(recovery.amount).toFixed(2)}</td>
                <td>${recovery.time}</td>
                <td><button onclick="deleteRecovery(${recovery.id})" class="action-btn delete-btn"><i class="fas fa-trash"></i></button></td>
            `;
            recoveriesTable.appendChild(row);
        });
    } else {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="4" style="text-align: center;">No recoveries recorded</td>`;
        recoveriesTable.appendChild(row);
    }
    
    // Update supplier payments table
    const supplierPaymentsTable = document.getElementById('supplier-payments-table').querySelector('tbody');
    supplierPaymentsTable.innerHTML = '';
    
    if (currentRecoveryDay.supplier_payments && currentRecoveryDay.supplier_payments.length > 0) {
        currentRecoveryDay.supplier_payments.forEach((payment) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${payment.supplier_name}</td>
                <td>${parseFloat(payment.amount).toFixed(2)}</td>
                <td>${payment.account}</td>
                <td>${payment.time}</td>
                <td><button onclick="deleteSupplierPayment(${payment.id})" class="action-btn delete-btn"><i class="fas fa-trash"></i></button></td>
            `;
            supplierPaymentsTable.appendChild(row);
        });
    } else {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="5" style="text-align: center;">No supplier payments recorded</td>`;
        supplierPaymentsTable.appendChild(row);
    }
    
    // Update recovery expenses table
    const recoveryExpensesTable = document.getElementById('recovery-expenses-table').querySelector('tbody');
    recoveryExpensesTable.innerHTML = '';
    
    if (currentRecoveryDay.expenses && currentRecoveryDay.expenses.length > 0) {
        currentRecoveryDay.expenses.forEach((expense) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${expense.description}</td>
                <td>${parseFloat(expense.amount).toFixed(2)}</td>
                <td>${expense.time}</td>
                <td><button onclick="deleteRecoveryExpense(${expense.id})" class="action-btn delete-btn"><i class="fas fa-trash"></i></button></td>
            `;
            recoveryExpensesTable.appendChild(row);
        });
    } else {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="4" style="text-align: center;">No recovery expenses recorded</td>`;
        recoveryExpensesTable.appendChild(row);
    }
}

function resetRecoverySummary() {
    document.getElementById('total-recovered').textContent = '0.00';
    document.getElementById('total-paid-suppliers').textContent = '0.00';
    document.getElementById('total-recovery-expenses').textContent = '0.00';
    document.getElementById('recovery-remaining').textContent = '0.00';
    
    const recoveriesTable = document.getElementById('recoveries-table').querySelector('tbody');
    recoveriesTable.innerHTML = '<tr><td colspan="4" style="text-align: center;">No recoveries recorded</td></tr>';
    
    const supplierPaymentsTable = document.getElementById('supplier-payments-table').querySelector('tbody');
    supplierPaymentsTable.innerHTML = '<tr><td colspan="5" style="text-align: center;">No supplier payments recorded</td></tr>';
    
    const recoveryExpensesTable = document.getElementById('recovery-expenses-table').querySelector('tbody');
    recoveryExpensesTable.innerHTML = '<tr><td colspan="4" style="text-align: center;">No recovery expenses recorded</td></tr>';
}

async function deleteRecovery(recoveryId) {
    if (confirm('Are you sure you want to delete this recovery?')) {
        try {
            await apiCall(`/recovery/recoveries/${recoveryId}`, { method: 'DELETE' });
            loadRecoveryDay(currentRecoveryDay.date);
            populateRecoveryDropdowns();
            alert('Recovery deleted successfully!');
        } catch (error) {
            console.error('Failed to delete recovery:', error);
        }
    }
}

async function deleteSupplierPayment(paymentId) {
    if (confirm('Are you sure you want to delete this supplier payment?')) {
        try {
            await apiCall(`/recovery/supplier-payments/${paymentId}`, { method: 'DELETE' });
            loadRecoveryDay(currentRecoveryDay.date);
            alert('Supplier payment deleted successfully!');
        } catch (error) {
            console.error('Failed to delete supplier payment:', error);
        }
    }
}

async function deleteRecoveryExpense(expenseId) {
    if (confirm('Are you sure you want to delete this recovery expense?')) {
        try {
            await apiCall(`/recovery/expenses/${expenseId}`, { method: 'DELETE' });
            loadRecoveryDay(currentRecoveryDay.date);
            alert('Recovery expense deleted successfully!');
        } catch (error) {
            console.error('Failed to delete recovery expense:', error);
        }
    }
}

// Bank Account Management
async function loadBankTransactions() {
    try {
        const data = await apiCall('/bank/transactions');
        const bankTable = document.getElementById('bank-transactions-table').querySelector('tbody');
        bankTable.innerHTML = '';
        
        if (data.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `<td colspan="6" style="text-align: center; padding: 20px;">No bank transactions found.</td>`;
            bankTable.appendChild(row);
            return;
        }
        
        data.forEach(transaction => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${transaction.date}</td>
                <td>${transaction.type}</td>
                <td>${parseFloat(transaction.amount).toFixed(2)}</td>
                <td>${transaction.source}</td>
                <td>${transaction.description}</td>
                <td>${transaction.time}</td>
            `;
            bankTable.appendChild(row);
        });
        
        // Store for reports
        storeDataLocally('bankTransactionsData', data);
    } catch (error) {
        console.error('Failed to load bank transactions:', error);
    }
}

async function loadBankSummary() {
    try {
        const summary = await apiCall('/bank/summary');
        
        document.getElementById('total-bank-balance').textContent = parseFloat(summary.totalBalance).toFixed(2);
        document.getElementById('total-deposits').textContent = parseFloat(summary.totalDeposits).toFixed(2);
        document.getElementById('total-withdrawals').textContent = parseFloat(summary.totalWithdrawals).toFixed(2);
    } catch (error) {
        console.error('Failed to load bank summary:', error);
    }
}

async function addBankTransaction() {
    const date = document.getElementById('bank-date').value;
    const type = document.getElementById('bank-transaction-type').value;
    const amount = parseFloat(document.getElementById('bank-amount-input').value);
    const source = document.getElementById('bank-source').value;
    const description = document.getElementById('bank-description').value.trim();
    
    if (!date || isNaN(amount) || amount <= 0 || !description) {
        alert('Please fill all fields with valid data');
        return;
    }
    
    try {
        await apiCall('/bank/transactions', {
            method: 'POST',
            body: JSON.stringify({
                date,
                type,
                amount,
                source,
                description,
                time: new Date().toLocaleTimeString()
            })
        });
        
        loadBankTransactions();
        loadBankSummary();
        
        // Clear form
        document.getElementById('bank-amount-input').value = '';
        document.getElementById('bank-description').value = '';
        
        alert('Bank transaction added successfully!');
    } catch (error) {
        console.error('Failed to add bank transaction:', error);
    }
}

// Reports - Complete implementations
async function generateInventoryReport() {
    try {
        const data = await apiCall('/inventory');
        let html = '<h3>Retail Inventory Report</h3>';
        html += '<table class="report-table"><thead><tr><th>Item</th><th>Price</th><th>Quantity</th><th>Value</th></tr></thead><tbody>';
        
        let totalValue = 0;
        
        data.forEach(item => {
            const value = parseFloat(item.price) * item.quantity;
            totalValue += value;
            
            html += `
                <tr>
                    <td>${item.name}</td>
                    <td>${parseFloat(item.price).toFixed(2)}</td>
                    <td>${item.quantity}</td>
                    <td>${value.toFixed(2)}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        html += `<p class="report-total"><strong>Total Retail Inventory Value:</strong> ${totalValue.toFixed(2)}</p>`;
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate inventory report:', error);
    }
}

async function generateMainInventoryReport() {
    try {
        const data = await apiCall('/supplier-items');
        let html = '<h3>Main Inventory Report (Supplier Items)</h3>';
        html += '<table class="report-table"><thead><tr><th>Supplier</th><th>Item</th><th>Price</th><th>Quantity</th><th>Weight/Unit</th><th>Total Weight</th><th>Value</th></tr></thead><tbody>';
        
        let totalValue = 0;
        let totalWeight = 0;
        
        data.forEach(item => {
            const value = item.price * item.quantity;
            const weight = item.quantity * item.weight_per_unit;
            totalValue += value;
            totalWeight += weight;
            
            html += `
                <tr>
                    <td>${item.supplier_name}</td>
                    <td>${item.item_name}</td>
                    <td>${item.price.toFixed(2)}</td>
                    <td>${item.quantity}</td>
                    <td>${item.weight_per_unit.toFixed(2)}</td>
                    <td>${weight.toFixed(2)}</td>
                    <td>${value.toFixed(2)}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        html += `<p class="report-total"><strong>Total Main Inventory Value:</strong> ${totalValue.toFixed(2)}</p>`;
        html += `<p class="report-total"><strong>Total Weight:</strong> ${totalWeight.toFixed(2)}</p>`;
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate main inventory report:', error);
    }
}

async function generateSalesReport() {
    try {
        const data = await apiCall('/sales');
        let html = '<h3>Sales Report</h3>';
        html += '<table class="report-table"><thead><tr><th>Date</th><th>Customer</th><th>Total</th><th>Paid</th><th>Balance</th><th>Payment Method</th></tr></thead><tbody>';
        
        let totalSales = 0;
        let totalPaid = 0;
        let totalBalance = 0;
        
        data.forEach(sale => {
            totalSales += parseFloat(sale.total);
            totalPaid += parseFloat(sale.payment_amount);
            totalBalance += parseFloat(sale.balance);
            
            html += `
                <tr>
                    <td>${sale.date}</td>
                    <td>${sale.customer_name || 'Walk-in'}</td>
                    <td>${parseFloat(sale.total).toFixed(2)}</td>
                    <td>${parseFloat(sale.payment_amount).toFixed(2)}</td>
                    <td>${parseFloat(sale.balance).toFixed(2)}</td>
                    <td>${sale.payment_method}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        html += `<div class="report-summary">
            <p class="report-total"><strong>Total Sales:</strong> ${totalSales.toFixed(2)}</p>
            <p class="report-total"><strong>Total Paid:</strong> ${totalPaid.toFixed(2)}</p>
            <p class="report-total"><strong>Total Balance:</strong> ${totalBalance.toFixed(2)}</p>
        </div>`;
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate sales report:', error);
    }
}

async function generateCustomerReport() {
    try {
        const data = await apiCall('/customers');
        let html = '<h3>Customer Balances Report</h3>';
        html += '<table class="report-table"><thead><tr><th>Customer</th><th>Phone</th><th>Address</th><th>Balance</th></tr></thead><tbody>';
        
        let totalBalance = 0;
        
        data.forEach(customer => {
            const balance = parseFloat(customer.balance);
            totalBalance += balance;
            
            html += `
                <tr>
                    <td>${customer.name}</td>
                    <td>${customer.phone || 'N/A'}</td>
                    <td>${customer.address || 'N/A'}</td>
                    <td>${balance.toFixed(2)}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        html += `<p class="report-total"><strong>Total Customer Balance:</strong> ${totalBalance.toFixed(2)}</p>`;
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate customer report:', error);
    }
}

async function generateSupplierReport() {
    try {
        const data = await apiCall('/suppliers');
        let html = '<h3>Supplier Report</h3>';
        html += '<table class="report-table"><thead><tr><th>Supplier</th><th>Contact</th><th>Address</th><th>Balance</th></tr></thead><tbody>';
        
        let totalBalance = 0;
        
        data.forEach(supplier => {
            const balance = parseFloat(supplier.balance);
            totalBalance += balance;
            
            html += `
                <tr>
                    <td>${supplier.name}</td>
                    <td>${supplier.contact || 'N/A'}</td>
                    <td>${supplier.address || 'N/A'}</td>
                    <td>${balance.toFixed(2)}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        html += `<p class="report-total"><strong>Total Supplier Balance:</strong> ${totalBalance.toFixed(2)}</p>`;
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate supplier report:', error);
    }
}

async function generateSalesmanReport() {
    try {
        const today = new Date().toISOString().split('T')[0];
        const day = await apiCall(`/salesman/days/${today}`);
        
        let html = '<h3>Salesman Daily Report</h3>';
        
        if (day) {
            const totalSales = day.sales ? day.sales.reduce((sum, sale) => sum + parseFloat(sale.amount), 0) : 0;
            const totalExpenses = day.expenses ? day.expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0) : 0;
            const totalCashPayments = day.cash_payments ? day.cash_payments.reduce((sum, payment) => sum + parseFloat(payment.amount), 0) : 0;
            const totalBankTransfers = day.bank_transfers ? day.bank_transfers.reduce((sum, transfer) => sum + parseFloat(transfer.amount), 0) : 0;
            const remaining = totalSales - totalExpenses - totalCashPayments - totalBankTransfers;
            
            html += `
                <div class="report-summary">
                    <p><strong>Date:</strong> ${day.date}</p>
                    <p><strong>Total Sales:</strong> ${totalSales.toFixed(2)}</p>
                    <p><strong>Total Expenses:</strong> ${totalExpenses.toFixed(2)}</p>
                    <p><strong>Cash Payments:</strong> ${totalCashPayments.toFixed(2)}</p>
                    <p><strong>Bank Transfers:</strong> ${totalBankTransfers.toFixed(2)}</p>
                    <p><strong>Remaining Amount:</strong> ${remaining.toFixed(2)}</p>
                </div>
            `;
        } else {
            html += '<p>No salesman data available for today.</p>';
        }
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate salesman report:', error);
    }
}

async function generateRecoveryReport() {
    try {
        const today = new Date().toISOString().split('T')[0];
        const day = await apiCall(`/recovery/days/${today}`);
        
        let html = '<h3>Recovery Daily Report</h3>';
        
        if (day) {
            const totalRecovered = day.recoveries ? day.recoveries.reduce((sum, r) => sum + parseFloat(r.amount), 0) : 0;
            const totalPaid = day.supplier_payments ? day.supplier_payments.reduce((sum, p) => sum + parseFloat(p.amount), 0) : 0;
            const totalExpenses = day.expenses ? day.expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0) : 0;
            const totalBankTransfers = day.bank_transfers ? day.bank_transfers.reduce((sum, transfer) => sum + parseFloat(transfer.amount), 0) : 0;
            const remaining = totalRecovered - totalPaid - totalExpenses - totalBankTransfers;
            
            html += `
                <div class="report-summary">
                    <p><strong>Date:</strong> ${day.date}</p>
                    <p><strong>Total Recovered:</strong> ${totalRecovered.toFixed(2)}</p>
                    <p><strong>Supplier Payments:</strong> ${totalPaid.toFixed(2)}</p>
                    <p><strong>Recovery Expenses:</strong> ${totalExpenses.toFixed(2)}</p>
                    <p><strong>Bank Transfers:</strong> ${totalBankTransfers.toFixed(2)}</p>
                    <p><strong>Remaining Amount:</strong> ${remaining.toFixed(2)}</p>
                </div>
            `;
        } else {
            html += '<p>No recovery data available for today.</p>';
        }
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate recovery report:', error);
    }
}

async function generateBankReport() {
    try {
        const summary = await apiCall('/bank/summary');
        const transactions = await apiCall('/bank/transactions');
        
        let html = '<h3>Bank Account Report</h3>';
        
        html += `
            <div class="report-summary">
                <p><strong>Total Balance:</strong> ${parseFloat(summary.totalBalance).toFixed(2)}</p>
                <p><strong>Total Deposits:</strong> ${parseFloat(summary.totalDeposits).toFixed(2)}</p>
                <p><strong>Total Withdrawals:</strong> ${parseFloat(summary.totalWithdrawals).toFixed(2)}</p>
            </div>
        `;
        
        html += '<h4>Recent Transactions</h4>';
        html += '<table class="report-table"><thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Source</th><th>Description</th></tr></thead><tbody>';
        
        transactions.slice(0, 10).forEach(transaction => {
            html += `
                <tr>
                    <td>${transaction.date}</td>
                    <td>${transaction.type}</td>
                    <td>${parseFloat(transaction.amount).toFixed(2)}</td>
                    <td>${transaction.source}</td>
                    <td>${transaction.description}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate bank report:', error);
    }
}

async function generateMonthlySalesReport() {
    try {
        const sales = await apiCall('/sales');
        
        // Group sales by month
        const monthlySales = {};
        sales.forEach(sale => {
            const month = sale.date.substring(0, 7); // YYYY-MM
            if (!monthlySales[month]) {
                monthlySales[month] = { total: 0, paid: 0, balance: 0, count: 0 };
            }
            monthlySales[month].total += parseFloat(sale.total);
            monthlySales[month].paid += parseFloat(sale.payment_amount);
            monthlySales[month].balance += parseFloat(sale.balance);
            monthlySales[month].count++;
        });
        
        let html = '<h3>Monthly Sales Report</h3>';
        html += '<table class="report-table"><thead><tr><th>Month</th><th>Sales Count</th><th>Total Sales</th><th>Total Paid</th><th>Total Balance</th></tr></thead><tbody>';
        
        Object.keys(monthlySales).sort().reverse().forEach(month => {
            const data = monthlySales[month];
            html += `
                <tr>
                    <td>${month}</td>
                    <td>${data.count}</td>
                    <td>${data.total.toFixed(2)}</td>
                    <td>${data.paid.toFixed(2)}</td>
                    <td>${data.balance.toFixed(2)}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        
        document.getElementById('report-results').innerHTML = html;
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate monthly sales report:', error);
    }
}

async function generateInventoryHistoryReport() {
    try {
        // This would require a new API endpoint for inventory history
        document.getElementById('report-results').innerHTML = '<h3>Inventory History Report - API endpoint needed</h3><p>This report requires additional backend implementation.</p>';
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate inventory history report:', error);
    }
}

async function generateStockTransferReport() {
    try {
        // This would require a new API endpoint for stock transfer history
        document.getElementById('report-results').innerHTML = '<h3>Stock Transfer Report - API endpoint needed</h3><p>This report requires additional backend implementation.</p>';
        document.getElementById('sales-chart-container').style.display = 'none';
    } catch (error) {
        console.error('Failed to generate stock transfer report:', error);
    }
}

// Utility function to store data temporarily for dropdowns
function storeDataLocally(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}