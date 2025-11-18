/**
 * Attendance History JavaScript
 */

const refreshHistoryBtn = document.getElementById('refreshHistory');
const clearHistoryBtn = document.getElementById('clearHistory');
const historyList = document.getElementById('historyList');
const totalSessions = document.getElementById('totalSessions');
const totalSuccess = document.getElementById('totalSuccess');
const totalFailed = document.getElementById('totalFailed');
const successRate = document.getElementById('successRate');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadHistory();

  refreshHistoryBtn.addEventListener('click', loadHistory);
  clearHistoryBtn.addEventListener('click', handleClearHistory);
});

/**
 * Load attendance history
 */
async function loadHistory() {
  try {
    historyList.innerHTML = '<div class="loading">Đang tải...</div>';

    const response = await fetch('/api/attendance/history');
    const data = await response.json();

    if (data.success) {
      displayHistory(data.history);
      updateStats(data.history);
    } else {
      historyList.innerHTML = '<div class="empty-state">Lỗi khi tải lịch sử</div>';
    }
  } catch (error) {
    console.error('Error loading history:', error);
    historyList.innerHTML = '<div class="empty-state">Không thể kết nối đến server</div>';
  }
}

/**
 * Display history list
 */
function displayHistory(history) {
  if (history.length === 0) {
    historyList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <p>Chưa có lịch sử điểm danh</p>
        <p>Quét QR code để bắt đầu!</p>
      </div>
    `;
    return;
  }

  // Reverse to show newest first
  const reversedHistory = [...history].reverse();

  let html = '';

  reversedHistory.forEach((item, index) => {
    const summary = item.summary || {};
    const hasError = !!item.error;

    html += `
      <div class="history-item">
        <div class="history-header">
          <div class="history-time">
            📅 ${formatDate(item.timestamp)}
          </div>
          <div class="history-session">
            Session #${item.sessionId}
          </div>
        </div>

        ${item.qrInfo ? `
          <div style="font-size: 0.9rem; color: #666; margin: 10px 0;">
            <strong>QR Pass:</strong> <code>${item.qrInfo.qrpass}</code> |
            <strong>Session ID:</strong> <code>${item.qrInfo.sessid}</code>
          </div>
        ` : ''}

        <div class="history-summary">
          ${!hasError ? `
            <span class="summary-badge badge-success">
              ✅ ${summary.success || 0} thành công
            </span>
            <span class="summary-badge badge-failed">
              ❌ ${summary.failed || 0} thất bại
            </span>
          ` : `
            <span class="summary-badge badge-failed">
              ❌ Lỗi
            </span>
          `}
          <span class="summary-badge badge-info">
            ⏱️ ${summary.duration || 0}s
          </span>
        </div>

        ${hasError ? `
          <div class="history-details">
            <strong>Lỗi:</strong> ${escapeHtml(item.error)}
          </div>
        ` : ''}

        ${item.accounts && item.accounts.length > 0 ? `
          <button class="btn btn-secondary btn-small" onclick="toggleDetails(${index})">
            <span id="toggle-icon-${index}">▼</span> Chi tiết
          </button>
          <div id="details-${index}" class="history-details" style="display: none;">
            <div class="history-accounts">
              ${item.accounts.map(acc => `
                <div class="history-account">
                  ${acc.success ? '✅' : '❌'}
                  <strong>${escapeHtml(acc.username)}</strong>
                  <span style="color: #666;">
                    ${acc.success ? (acc.message || 'Thành công') : (acc.error || 'Thất bại')}
                  </span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  });

  historyList.innerHTML = html;
}

/**
 * Toggle details for a history item
 */
function toggleDetails(index) {
  const details = document.getElementById(`details-${index}`);
  const icon = document.getElementById(`toggle-icon-${index}`);

  if (details.style.display === 'none') {
    details.style.display = 'block';
    icon.textContent = '▲';
  } else {
    details.style.display = 'none';
    icon.textContent = '▼';
  }
}

/**
 * Update statistics
 */
function updateStats(history) {
  if (history.length === 0) {
    totalSessions.textContent = '0';
    totalSuccess.textContent = '0';
    totalFailed.textContent = '0';
    successRate.textContent = '0%';
    return;
  }

  let successCount = 0;
  let failedCount = 0;

  history.forEach(item => {
    if (item.summary) {
      successCount += item.summary.success || 0;
      failedCount += item.summary.failed || 0;
    }
  });

  const total = successCount + failedCount;
  const rate = total > 0 ? ((successCount / total) * 100).toFixed(1) : 0;

  totalSessions.textContent = history.length;
  totalSuccess.textContent = successCount;
  totalFailed.textContent = failedCount;
  successRate.textContent = rate + '%';
}

/**
 * Handle clear history
 */
async function handleClearHistory() {
  if (!confirm('Bạn có chắc muốn xóa toàn bộ lịch sử?')) {
    return;
  }

  try {
    const response = await fetch('/api/attendance/history', {
      method: 'DELETE'
    });

    const data = await response.json();

    if (data.success) {
      showToast('Đã xóa lịch sử', 'success');
      loadHistory();
    } else {
      showToast('Lỗi: ' + data.error, 'error');
    }
  } catch (error) {
    console.error('Error clearing history:', error);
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
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  if (!text) return '';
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
