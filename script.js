// ============================================
// GLOBAL VARIABLES & CONSTANTS
// ============================================
const STORAGE_KEY = 'ipt_demo_v2';
let currentUser = null;
let editingItemId = null;

window.db = {
    accounts: [],
    departments: [],
    employees: [],
    requests: []
};

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    loadFromStorage();
    checkAuthOnLoad();
    setupEventListeners();
    if (!window.location.hash) window.location.hash = '#/';
    handleRouting();
});

// ============================================
// STORAGE
// ============================================
function loadFromStorage() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) { window.db = JSON.parse(stored); }
        else { seedDatabase(); }
    } catch (e) { seedDatabase(); }
}

function saveToStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
    } catch (e) {
        showToast('Error saving data', 'danger');
    }
}

function seedDatabase() {
    window.db = {
        accounts: [{
            id: generateId(), firstName: 'Admin', lastName: 'User',
            email: 'admin@example.com', password: 'Password123!',
            role: 'Admin', verified: true
        }],
        departments: [],
        employees: [],
        requests: []
    };
    saveToStorage();
}

function generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ============================================
// AUTH
// ============================================
function checkAuthOnLoad() {
    const token = localStorage.getItem('auth_token');
    if (token) {
        const user = window.db.accounts.find(a => a.email === token && a.verified);
        if (user) setAuthState(true, user);
        else localStorage.removeItem('auth_token');
    }
}

function setAuthState(isAuth, user = null) {
    currentUser = user;
    const body = document.body;
    if (isAuth && user) {
        body.classList.remove('not-authenticated');
        body.classList.add('authenticated');
        body.classList.toggle('is-admin', user.role === 'Admin');
        document.getElementById('navbar-username').textContent = user.firstName + ' ' + user.lastName;
    } else {
        body.classList.remove('authenticated', 'is-admin');
        body.classList.add('not-authenticated');
        currentUser = null;
    }
}

// ============================================
// ROUTING
// ============================================
function navigateTo(hash) { window.location.hash = hash; }

function handleRouting() {
    const hash = window.location.hash || '#/';
    const route = hash.substring(2);
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    const protectedRoutes = ['profile','employees','departments','accounts','requests'];
    const adminRoutes     = ['employees','departments','accounts'];

    if (protectedRoutes.includes(route) && !currentUser) {
        showToast('Please login to access this page', 'warning');
        navigateTo('#/login'); return;
    }
    if (adminRoutes.includes(route) && currentUser?.role !== 'Admin') {
        showToast('Admin access required', 'danger');
        navigateTo('#/'); return;
    }

    const pageMap = {
        '': 'home-page', 'home': 'home-page', 'register': 'register-page',
        'verify-email': 'verify-email-page', 'login': 'login-page',
        'profile': 'profile-page', 'employees': 'employees-page',
        'departments': 'departments-page', 'accounts': 'accounts-page',
        'requests': 'requests-page'
    };
    const pageId = pageMap[route] || 'home-page';

    if (route === 'verify-email') displayVerifyEmail();
    if (route === 'profile')      renderProfile();
    if (route === 'employees')    renderEmployees();
    if (route === 'departments')  renderDepartments();
    if (route === 'accounts')     renderAccounts();
    if (route === 'requests')     renderRequests();

    const page = document.getElementById(pageId);
    if (page) page.classList.add('active');
}
window.addEventListener('hashchange', handleRouting);

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('simulate-verify-btn').addEventListener('click', handleSimulateVerify);
}

// ============================================
// REGISTER
// ============================================
function handleRegister(e) {
    e.preventDefault();
    const firstName = document.getElementById('reg-firstname').value.trim();
    const lastName  = document.getElementById('reg-lastname').value.trim();
    const email     = document.getElementById('reg-email').value.trim().toLowerCase();
    const password  = document.getElementById('reg-password').value;

    if (window.db.accounts.find(a => a.email === email)) {
        showToast('Email already registered', 'danger'); return;
    }
    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'danger'); return;
    }

    window.db.accounts.push({ id: generateId(), firstName, lastName, email, password, role: 'User', verified: false });
    saveToStorage();
    localStorage.setItem('unverified_email', email);
    showToast('Account created! Please verify your email.', 'success');
    document.getElementById('register-form').reset();
    navigateTo('#/verify-email');
}

// ============================================
// VERIFY
// ============================================
function displayVerifyEmail() {
    const email = localStorage.getItem('unverified_email');
    if (email) document.getElementById('verify-email-display').textContent = email;
}

function handleSimulateVerify() {
    const email = localStorage.getItem('unverified_email');
    if (!email) { showToast('No email to verify', 'danger'); return; }
    const account = window.db.accounts.find(a => a.email === email);
    if (account) {
        account.verified = true;
        saveToStorage();
        localStorage.removeItem('unverified_email');
        showToast('Email verified!', 'success');
        setTimeout(() => {
            document.getElementById('login-success-msg').classList.remove('d-none');
            navigateTo('#/login');
        }, 500);
    }
}

// ============================================
// LOGIN / LOGOUT
// ============================================
function handleLogin(e) {
    e.preventDefault();
    const email    = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    const account  = window.db.accounts.find(a => a.email === email && a.password === password && a.verified);

    if (account) {
        localStorage.setItem('auth_token', email);
        setAuthState(true, account);
        showToast('Login successful!', 'success');
        document.getElementById('login-form').reset();
        navigateTo('#/profile');
    } else {
        showToast('Invalid credentials or email not verified', 'danger');
    }
}

function handleLogout(e) {
    e.preventDefault();
    localStorage.removeItem('auth_token');
    setAuthState(false);
    showToast('Logged out successfully', 'info');
    navigateTo('#/');
}

// ============================================
// PROFILE
// ============================================
function renderProfile() {
    if (!currentUser) return;
    document.getElementById('profile-content').innerHTML = `
        <div class="profile-info">
            <h4>${currentUser.firstName} ${currentUser.lastName}</h4>
            <p><strong>Email:</strong> ${currentUser.email}</p>
            <p><strong>Role:</strong>
                <span class="badge bg-${currentUser.role === 'Admin' ? 'danger' : 'primary'}">${currentUser.role}</span>
            </p>
        </div>
        <button class="btn btn-primary" onclick="openEditProfile(); showModal('editProfileModal');">
            <i class="bi bi-pencil"></i> Edit Profile
        </button>
    `;
}

function openEditProfile() {
    document.getElementById('edit-profile-firstname').value = currentUser.firstName;
    document.getElementById('edit-profile-lastname').value  = currentUser.lastName;
}

function saveProfileEdit() {
    const firstName = document.getElementById('edit-profile-firstname').value.trim();
    const lastName  = document.getElementById('edit-profile-lastname').value.trim();
    if (!firstName || !lastName) { showToast('Please fill all fields', 'warning'); return; }

    const account = window.db.accounts.find(a => a.id === currentUser.id);
    if (account) {
        account.firstName = firstName; account.lastName = lastName;
        currentUser.firstName = firstName; currentUser.lastName = lastName;
        saveToStorage();
        showToast('Profile updated successfully', 'success');
        hideModal('editProfileModal');
        renderProfile();
        setAuthState(true, currentUser);
    }
}

// ============================================
// EMPLOYEES
// ============================================
function renderEmployees() {
    const content = document.getElementById('employees-content');
    if (window.db.employees.length === 0) {
        content.innerHTML = `<div class="empty-state"><i class="bi bi-people"></i><p>No employees yet.</p></div>`;
        return;
    }
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead><tr>
                    <th>ID</th><th>Name</th><th>Position</th><th>Department</th><th>Hire Date</th><th>Actions</th>
                </tr></thead><tbody>`;
    window.db.employees.forEach(emp => {
        const user = window.db.accounts.find(a => a.email === emp.userEmail);
        const dept = window.db.departments.find(d => d.id === emp.departmentId);
        html += `
            <tr>
                <td>${emp.employeeId}</td>
                <td>${user ? user.firstName + ' ' + user.lastName : emp.userEmail}</td>
                <td>${emp.position}</td>
                <td>${dept ? dept.name : 'N/A'}</td>
                <td>${emp.hireDate || 'N/A'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="editEmployee('${emp.id}')">
                            <i class="bi bi-pencil"></i> Edit
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteEmployee('${emp.id}')">
                            <i class="bi bi-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>`;
    });
    html += `</tbody></table></div>`;
    content.innerHTML = html;
}

function openEmployeeModal(id = null) {
    editingItemId = id || null;

    // Reset all fields
    document.getElementById('employeeModalTitle').textContent = id ? 'Edit Employee' : 'Add Employee';
    document.getElementById('employee-id').value       = '';
    document.getElementById('employee-email').value    = '';
    document.getElementById('employee-position').value = '';
    document.getElementById('employee-hiredate').value = '';

    // Rebuild department dropdown fresh
    const deptSelect = document.getElementById('employee-department');
    deptSelect.innerHTML = '<option value="">Select Department</option>';
    window.db.departments.forEach(dept => {
        const opt = document.createElement('option');
        opt.value = dept.id; opt.textContent = dept.name;
        deptSelect.appendChild(opt);
    });
    deptSelect.value = '';

    if (id) {
        const emp = window.db.employees.find(e => e.id === id);
        if (emp) {
            document.getElementById('employee-id').value       = emp.employeeId;
            document.getElementById('employee-email').value    = emp.userEmail;
            document.getElementById('employee-position').value = emp.position;
            document.getElementById('employee-hiredate').value = emp.hireDate;
            for (let opt of deptSelect.options) opt.selected = (opt.value === emp.departmentId);
        }
    }
}

function editEmployee(id) { openEmployeeModal(id); showModal('employeeModal'); }

function saveEmployee() {
    const employeeId   = document.getElementById('employee-id').value.trim();
    const userEmail    = document.getElementById('employee-email').value.trim().toLowerCase();
    const position     = document.getElementById('employee-position').value.trim();
    const departmentId = document.getElementById('employee-department').value;
    const hireDate     = document.getElementById('employee-hiredate').value;

    if (!employeeId || !userEmail || !position || !departmentId || !hireDate) {
        showToast('Please fill all fields', 'warning'); return;
    }
    if (!window.db.accounts.find(a => a.email === userEmail)) {
        showToast('No account found with that email', 'danger'); return;
    }

    if (editingItemId) {
        const emp = window.db.employees.find(e => e.id === editingItemId);
        if (!emp) { showToast('Employee not found', 'danger'); return; }
        emp.employeeId = employeeId; emp.userEmail = userEmail;
        emp.position = position; emp.departmentId = departmentId; emp.hireDate = hireDate;
        saveToStorage(); showToast('Employee updated successfully', 'success');
    } else {
        if (window.db.employees.find(e => e.employeeId === employeeId)) {
            showToast('Employee ID already exists', 'danger'); return;
        }
        window.db.employees.push({ id: generateId(), employeeId, userEmail, position, departmentId, hireDate });
        saveToStorage(); showToast('Employee added successfully', 'success');
    }

    editingItemId = null;
    hideModal('employeeModal');
    renderEmployees();
}

function deleteEmployee(id) {
    if (confirm('Are you sure you want to delete this employee?')) {
        window.db.employees = window.db.employees.filter(e => e.id !== id);
        saveToStorage(); showToast('Employee deleted', 'info'); renderEmployees();
    }
}

// ============================================
// DEPARTMENTS
// ============================================
function renderDepartments() {
    const content = document.getElementById('departments-content');
    if (window.db.departments.length === 0) {
        content.innerHTML = `<div class="empty-state"><i class="bi bi-building"></i><p>No departments yet.</p></div>`;
        return;
    }
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead><tr><th>Name</th><th>Description</th><th>Actions</th></tr></thead><tbody>`;
    window.db.departments.forEach(dept => {
        html += `
            <tr>
                <td><strong>${dept.name}</strong></td>
                <td>${dept.description}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="editDepartment('${dept.id}')">
                            <i class="bi bi-pencil"></i> Edit
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteDepartment('${dept.id}')">
                            <i class="bi bi-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>`;
    });
    html += `</tbody></table></div>`;
    content.innerHTML = html;
}

function openDepartmentModal(id = null) {
    editingItemId = id || null;
    document.getElementById('departmentModalTitle').textContent = id ? 'Edit Department' : 'Add Department';
    document.getElementById('department-name').value        = '';
    document.getElementById('department-description').value = '';

    if (id) {
        const dept = window.db.departments.find(d => d.id === id);
        if (dept) {
            document.getElementById('department-name').value        = dept.name;
            document.getElementById('department-description').value = dept.description;
        }
    }
}

function editDepartment(id) { openDepartmentModal(id); showModal('departmentModal'); }

function saveDepartment() {
    const name        = document.getElementById('department-name').value.trim();
    const description = document.getElementById('department-description').value.trim();

    if (!name || !description) { showToast('Please fill all fields', 'warning'); return; }

    if (editingItemId) {
        const dept = window.db.departments.find(d => d.id === editingItemId);
        if (!dept) { showToast('Department not found', 'danger'); return; }
        dept.name = name; dept.description = description;
        saveToStorage(); showToast('Department updated successfully', 'success');
    } else {
        if (window.db.departments.find(d => d.name.toLowerCase() === name.toLowerCase())) {
            showToast('A department with that name already exists', 'danger'); return;
        }
        window.db.departments.push({ id: generateId(), name, description });
        saveToStorage(); showToast('Department added successfully', 'success');
    }

    editingItemId = null;
    hideModal('departmentModal');
    renderDepartments();
}

function deleteDepartment(id) {
    if (window.db.employees.some(e => e.departmentId === id)) {
        showToast('Cannot delete a department that has employees', 'danger'); return;
    }
    if (confirm('Are you sure you want to delete this department?')) {
        window.db.departments = window.db.departments.filter(d => d.id !== id);
        saveToStorage(); showToast('Department deleted', 'info'); renderDepartments();
    }
}

// ============================================
// ACCOUNTS
// ============================================
function renderAccounts() {
    const content = document.getElementById('accounts-content');
    if (window.db.accounts.length === 0) {
        content.innerHTML = `<div class="empty-state"><i class="bi bi-person-circle"></i><p>No accounts yet.</p></div>`;
        return;
    }
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead><tr>
                    <th>Name</th><th>Email</th><th>Role</th><th>Verified</th><th>Actions</th>
                </tr></thead><tbody>`;
    window.db.accounts.forEach(acc => {
        const isSelf = currentUser && acc.id === currentUser.id;
        html += `
            <tr>
                <td><strong>${acc.firstName} ${acc.lastName}</strong></td>
                <td>${acc.email}</td>
                <td><span class="role-text">${acc.role}</span></td>
                <td>${acc.verified
                    ? '<i class="bi bi-check-circle-fill text-success"></i>'
                    : '<i class="bi bi-x-circle-fill text-danger"></i>'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="editAccount('${acc.id}')">
                            <i class="bi bi-pencil"></i> Edit
                        </button>
                        <button class="btn btn-sm btn-warning" onclick="resetPassword('${acc.id}')">
                            <i class="bi bi-key"></i> Reset PW
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteAccount('${acc.id}')"
                            ${isSelf ? 'disabled title="Cannot delete your own account"' : ''}>
                            <i class="bi bi-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>`;
    });
    html += `</tbody></table></div>`;
    content.innerHTML = html;
}

function openAccountModal(id = null) {
    editingItemId = id || null;

    const title         = document.getElementById('accountModalTitle');
    const passwordGroup = document.getElementById('account-password-group');
    const passwordInput = document.getElementById('account-password');
    const roleSelect    = document.getElementById('account-role');

    // Always clear all fields first
    document.getElementById('account-firstname').value  = '';
    document.getElementById('account-lastname').value   = '';
    document.getElementById('account-email').value      = '';
    passwordInput.value                                  = '';
    document.getElementById('account-verified').checked = false;
    roleSelect.value                                     = 'User';

    if (id) {
        title.textContent = 'Edit Account';
        const acc = window.db.accounts.find(a => a.id === id);
        if (acc) {
            document.getElementById('account-firstname').value  = acc.firstName;
            document.getElementById('account-lastname').value   = acc.lastName;
            document.getElementById('account-email').value      = acc.email;
            document.getElementById('account-verified').checked = acc.verified === true;
            // Reliably set role
            for (let opt of roleSelect.options) opt.selected = (opt.value === acc.role);
        }
        // Hide & disable password in edit mode so it doesn't block submission
        passwordGroup.style.display = 'none';
        passwordInput.removeAttribute('required');
        passwordInput.removeAttribute('minlength');
        passwordInput.disabled = true;
    } else {
        title.textContent = 'Add Account';
        passwordGroup.style.display = 'block';
        passwordInput.disabled = false;
        passwordInput.setAttribute('required', 'required');
        passwordInput.setAttribute('minlength', '6');
    }
}

function editAccount(id) { openAccountModal(id); showModal('accountModal'); }

function saveAccount() {
    const firstName = document.getElementById('account-firstname').value.trim();
    const lastName  = document.getElementById('account-lastname').value.trim();
    const email     = document.getElementById('account-email').value.trim().toLowerCase();
    const password  = document.getElementById('account-password').value;
    const role      = document.getElementById('account-role').value;
    const verified  = document.getElementById('account-verified').checked;

    if (!firstName || !lastName || !email || !role) {
        showToast('Please fill all required fields', 'warning'); return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('Please enter a valid email address', 'warning'); return;
    }

    if (editingItemId) {
        const acc = window.db.accounts.find(a => a.id === editingItemId);
        if (!acc) { showToast('Account not found', 'danger'); return; }

        const emailTaken = window.db.accounts.find(a => a.email === email && a.id !== editingItemId);
        if (emailTaken) { showToast('That email is already used by another account', 'danger'); return; }

        acc.firstName = firstName; acc.lastName = lastName;
        acc.email = email; acc.role = role; acc.verified = verified;

        if (currentUser && currentUser.id === acc.id) {
            currentUser = { ...acc };
            localStorage.setItem('auth_token', acc.email);
            setAuthState(true, currentUser);
        }
        saveToStorage(); showToast('Account updated successfully', 'success');
    } else {
        if (!password || password.length < 6) {
            showToast('Password must be at least 6 characters', 'danger'); return;
        }
        if (window.db.accounts.find(a => a.email === email)) {
            showToast('An account with that email already exists', 'danger'); return;
        }
        window.db.accounts.push({ id: generateId(), firstName, lastName, email, password, role, verified });
        saveToStorage(); showToast('Account added successfully', 'success');
    }

    editingItemId = null;
    hideModal('accountModal');
    renderAccounts();
}

// ============================================
// RESET PASSWORD
// ============================================
function resetPassword(id) {
    document.getElementById('reset-account-id').value   = id;
    document.getElementById('reset-new-password').value = '';
    showModal('resetPasswordModal');
}

function confirmResetPassword() {
    const id          = document.getElementById('reset-account-id').value;
    const newPassword = document.getElementById('reset-new-password').value;
    if (!newPassword || newPassword.length < 6) {
        showToast('Password must be at least 6 characters', 'danger'); return;
    }
    const acc = window.db.accounts.find(a => a.id === id);
    if (acc) {
        acc.password = newPassword;
        saveToStorage(); showToast('Password reset successfully', 'success');
        hideModal('resetPasswordModal');
    } else { showToast('Account not found', 'danger'); }
}

// ============================================
// DELETE ACCOUNT
// ============================================
function deleteAccount(id) {
    if (!currentUser) return;
    if (id === currentUser.id) { showToast('Cannot delete your own account', 'danger'); return; }
    const acc = window.db.accounts.find(a => a.id === id);
    if (!acc) { showToast('Account not found', 'danger'); return; }

    if (confirm(`Delete account for ${acc.firstName} ${acc.lastName}? This cannot be undone.`)) {
        window.db.employees = window.db.employees.filter(e => e.userEmail !== acc.email);
        window.db.accounts  = window.db.accounts.filter(a => a.id !== id);
        saveToStorage(); showToast('Account deleted', 'info'); renderAccounts();
    }
}

// ============================================
// REQUESTS
// ============================================
function renderRequests() {
    const content      = document.getElementById('requests-content');
    const userRequests = window.db.requests.filter(r => r.employeeEmail === currentUser.email);

    if (userRequests.length === 0) {
        content.innerHTML = `
            <div class="empty-state">
                <i class="bi bi-inbox"></i><p>You have no requests yet.</p>
                <button class="btn btn-primary" onclick="openRequestModal(); showModal('requestModal');">Create One</button>
            </div>`;
        return;
    }

    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead><tr><th>Date</th><th>Type</th><th>Items</th><th>Status</th></tr></thead><tbody>`;
    userRequests.forEach(req => {
        const cls = { 'Pending':'warning','Approved':'success','Rejected':'danger' }[req.status] || 'secondary';
        html += `
            <tr>
                <td>${new Date(req.date).toLocaleDateString()}</td>
                <td><strong>${req.type}</strong></td>
                <td>${req.items.map(i => `${i.name} (${i.quantity})`).join(', ')}</td>
                <td><span class="badge bg-${cls}">${req.status}</span></td>
            </tr>`;
    });
    html += `</tbody></table></div>`;
    content.innerHTML = html;
}

function openRequestModal() {
    document.getElementById('request-type').value = '';
    document.getElementById('request-items-container').innerHTML = '';
    addRequestItem();
}

function addRequestItem() {
    const container = document.getElementById('request-items-container');
    const itemId    = 'item_' + Date.now();
    const div       = document.createElement('div');
    div.className   = 'request-item'; div.id = itemId;
    div.innerHTML   = `
        <div class="row g-2">
            <div class="col-md-8">
                <input type="text" class="form-control" placeholder="Item name">
            </div>
            <div class="col-md-3">
                <input type="number" class="form-control" placeholder="Qty" value="1" min="1">
            </div>
            <div class="col-md-1">
                <button type="button" class="btn btn-danger btn-sm w-100" onclick="removeRequestItem('${itemId}')">
                    <i class="bi bi-x"></i>
                </button>
            </div>
        </div>`;
    container.appendChild(div);
}

function removeRequestItem(itemId) {
    const item = document.getElementById(itemId);
    if (item) item.remove();
}

function submitRequest() {
    const type = document.getElementById('request-type').value;
    if (!type) { showToast('Please select a request type', 'warning'); return; }

    const itemDivs = document.getElementById('request-items-container').querySelectorAll('.request-item');
    if (itemDivs.length === 0) { showToast('Please add at least one item', 'warning'); return; }

    const items = []; let valid = true;
    itemDivs.forEach(div => {
        const inputs = div.querySelectorAll('input');
        const name = inputs[0].value.trim();
        const qty  = parseInt(inputs[1].value);
        if (!name || !qty || qty < 1) valid = false;
        else items.push({ name, quantity: qty });
    });
    if (!valid) { showToast('Please fill all item fields with valid values', 'warning'); return; }

    window.db.requests.push({
        id: generateId(), type, items, status: 'Pending',
        date: new Date().toISOString(), employeeEmail: currentUser.email
    });
    saveToStorage();
    showToast('Request submitted successfully', 'success');
    hideModal('requestModal');
    renderRequests();
}

// ============================================
// UTILITIES
// ============================================
function showModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function hideModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = 'none';
    document.body.style.overflow = '';
}

document.addEventListener('click', function(e) {
    if (e.target.classList.contains('cm-modal')) {
        hideModal(e.target.id);
        editingItemId = null;
    }
});

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const body  = document.getElementById('toast-body');
    body.textContent  = message;
    toast.className   = `toast bg-${type} text-white`;
    new bootstrap.Toast(toast, { delay: 3000 }).show();
}