/**
 * Accounts Management JavaScript
 */

const addAccountForm = document.getElementById('addAccountForm');
const accountsList = document.getElementById('accountsList');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadAccounts();

  addAccountForm.addEventListener('submit', handleAddAccount);
});

/**
 * Load accounts from server
 */
async function loadAccounts() {
  try {
    accountsList.innerHTML = '<div class="loading">Đang tải...</div>';

    const response = await fetch('/api/accounts');
    const data = await response.json();

    if (data.success) {
      displayAccounts(data.accounts);
    } else {
      accountsList.innerHTML = '<div class="empty-state">Lỗi khi tải tài khoản</div>';
    }
  } catch (error) {
    console.error('Error loading accounts:', error);
    accountsList.innerHTML = '<div class="empty-state">Không thể kết nối đến server</div>';
  }
}

/**
 * Display accounts list
 */
function displayAccounts(accounts) {
  if (accounts.length === 0) {
    accountsList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <p>Chưa có tài khoản nào</p>
        <p>Thêm tài khoản đầu tiên ở trên ↑</p>
      </div>
    `;
    return;
  }

  let html = '';

  accounts.forEach(account => {
    html += `
      <div class="account-item">
        <div class="account-info">
          <div class="account-username">${escapeHtml(account.username)}</div>
          ${account.note ? `<div class="account-note">${escapeHtml(account.note)}</div>` : ''}
          <div class="account-note" style="font-size: 0.8rem; color: #999;">
            Tạo: ${formatDate(account.createdAt)}
          </div>
        </div>
        <div class="account-actions">
          <button class="btn-icon btn-delete" onclick="deleteAccount('${escapeHtml(account.username)}')">
            🗑️
          </button>
        </div>
      </div>
    `;
  });

  accountsList.innerHTML = html;
}

/**
 * Handle add account form submission
 */
async function handleAddAccount(e) {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const note = document.getElementById('note').value.trim();

  if (!username || !password) {
    showToast('Vui lòng nhập đầy đủ thông tin', 'error');
    return;
  }

  try {
    const response = await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, note })
    });

    const data = await response.json();

    if (data.success) {
      showToast('Thêm tài khoản thành công!', 'success');

      // Clear form
      addAccountForm.reset();

      // Reload accounts
      loadAccounts();
    } else {
      showToast('Lỗi: ' + data.error, 'error');
    }
  } catch (error) {
    console.error('Error adding account:', error);
    showToast('Không thể kết nối đến server', 'error');
  }
}

/**
 * Delete account
 */
async function deleteAccount(username) {
  if (!confirm(`Bạn có chắc muốn xóa tài khoản "${username}"?`)) {
    return;
  }

  try {
    const response = await fetch(`/api/accounts/${encodeURIComponent(username)}`, {
      method: 'DELETE'
    });

    const data = await response.json();

    if (data.success) {
      showToast('Đã xóa tài khoản', 'success');
      loadAccounts();
    } else {
      showToast('Lỗi: ' + data.error, 'error');
    }
  } catch (error) {
    console.error('Error deleting account:', error);
    showToast('Không thể kết nối đến server', 'error');
  }
}

/**
 * Format date
 */
function formatDate(dateString) {
  if (!dateString) return 'N/A';

  const date = new Date(dateString);
  return date.toLocaleDateString('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icon = type === 'success' ? '✅' : '❌';

  toast.innerHTML = `
    <div class="toast-icon">${icon}</div>
    <div class="toast-message">${message}</div>
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}
