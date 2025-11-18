/**
 * Main App - QR Scanner & Attendance
 */

let html5QrCode = null;
let currentQrUrl = null;

// DOM Elements
const startScannerBtn = document.getElementById('startScanner');
const stopScannerBtn = document.getElementById('stopScanner');
const manualUrlInput = document.getElementById('manualUrl');
const submitManualUrlBtn = document.getElementById('submitManualUrl');
const qrInfoSection = document.getElementById('qrInfoSection');
const qrInfo = document.getElementById('qrInfo');
const startAttendanceBtn = document.getElementById('startAttendance');
const progressSection = document.getElementById('progressSection');
const progressText = document.getElementById('progressText');
const resultsSection = document.getElementById('resultsSection');
const results = document.getElementById('results');
const scanAgainBtn = document.getElementById('scanAgain');
const accountCount = document.getElementById('accountCount');
const serverStatus = document.getElementById('serverStatus');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  checkServerHealth();
  loadAccountCount();

  // Event listeners
  startScannerBtn.addEventListener('click', startScanning);
  stopScannerBtn.addEventListener('click', stopScanning);
  submitManualUrlBtn.addEventListener('click', handleManualUrl);
  startAttendanceBtn.addEventListener('click', startAttendance);
  scanAgainBtn.addEventListener('click', resetScanner);

  // Allow Enter key in manual input
  manualUrlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleManualUrl();
    }
  });
});

/**
 * Check server health
 */
async function checkServerHealth() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();

    if (data.status === 'ok') {
      serverStatus.textContent = '● Online';
      serverStatus.className = 'status-value status-ok';
    } else {
      serverStatus.textContent = '● Error';
      serverStatus.className = 'status-value status-error';
    }
  } catch (error) {
    serverStatus.textContent = '● Offline';
    serverStatus.className = 'status-value status-error';
  }
}

/**
 * Load account count
 */
async function loadAccountCount() {
  try {
    const response = await fetch('/api/accounts');
    const data = await response.json();

    if (data.success) {
      accountCount.textContent = data.accounts.length;
    } else {
      accountCount.textContent = '0';
    }
  } catch (error) {
    accountCount.textContent = 'Error';
  }
}

/**
 * Start QR scanner
 */
async function startScanning() {
  try {
    html5QrCode = new Html5Qrcode("reader");

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0
    };

    await html5QrCode.start(
      { facingMode: "environment" }, // Use back camera
      config,
      onScanSuccess,
      onScanFailure
    );

    startScannerBtn.style.display = 'none';
    stopScannerBtn.style.display = 'block';

    showToast('Camera đã bật! Hướng camera vào QR code', 'success');
  } catch (error) {
    console.error('Scanner error:', error);
    showToast('Không thể bật camera. Vui lòng kiểm tra quyền truy cập.', 'error');
  }
}

/**
 * Stop QR scanner
 */
async function stopScanning() {
  if (html5QrCode) {
    try {
      await html5QrCode.stop();
      html5QrCode = null;

      startScannerBtn.style.display = 'block';
      stopScannerBtn.style.display = 'none';

      showToast('Camera đã tắt', 'success');
    } catch (error) {
      console.error('Error stopping scanner:', error);
    }
  }
}

/**
 * QR scan success callback
 */
function onScanSuccess(decodedText, decodedResult) {
  console.log('QR Scanned:', decodedText);

  // Stop scanner immediately
  stopScanning();

  // Validate and show QR info
  validateAndShowQR(decodedText);
}

/**
 * QR scan failure callback (ignore)
 */
function onScanFailure(error) {
  // Ignore scan failures (they happen constantly)
}

/**
 * Handle manual URL input
 */
function handleManualUrl() {
  const url = manualUrlInput.value.trim();

  if (!url) {
    showToast('Vui lòng nhập URL', 'error');
    return;
  }

  validateAndShowQR(url);
}

/**
 * Validate QR URL and show info
 */
async function validateAndShowQR(url) {
  try {
    const response = await fetch('/api/validate-qr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });

    const data = await response.json();

    if (data.success && data.valid) {
      currentQrUrl = url;
      displayQRInfo(data.info);
      showToast('QR code hợp lệ!', 'success');
    } else {
      showToast('QR code không hợp lệ. Vui lòng thử lại.', 'error');
      currentQrUrl = null;
    }
  } catch (error) {
    showToast('Lỗi khi validate QR code', 'error');
    console.error('Validation error:', error);
  }
}

/**
 * Display QR info
 */
function displayQRInfo(info) {
  qrInfo.innerHTML = `
    <p><strong>Host:</strong> <code>${info.host}</code></p>
    <p><strong>QR Pass:</strong> <code>${info.qrpass}</code></p>
    <p><strong>Session ID:</strong> <code>${info.sessid}</code></p>
    <p><strong>URL:</strong> <code style="word-break: break-all;">${info.url}</code></p>
  `;

  qrInfoSection.style.display = 'block';
  qrInfoSection.scrollIntoView({ behavior: 'smooth' });
}

/**
 * Start attendance process
 */
async function startAttendance() {
  if (!currentQrUrl) {
    showToast('Không có QR code nào được quét', 'error');
    return;
  }

  // Hide QR info, show progress
  qrInfoSection.style.display = 'none';
  progressSection.style.display = 'block';
  resultsSection.style.display = 'none';

  progressText.textContent = 'Đang gửi yêu cầu...';

  try {
    const response = await fetch('/api/attendance/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        qrUrl: currentQrUrl,
        headless: true // Always use headless on server
      })
    });

    const data = await response.json();

    if (data.success) {
      progressText.textContent = `Đang xử lý ${data.accountCount} tài khoản...`;
      showToast('Đã bắt đầu điểm danh!', 'success');

      // Poll for results (in real app, use WebSocket)
      setTimeout(() => {
        checkAttendanceResults();
      }, 5000); // Check after 5 seconds
    } else {
      throw new Error(data.error || 'Unknown error');
    }
  } catch (error) {
    progressSection.style.display = 'none';
    showToast('Lỗi: ' + error.message, 'error');
    console.error('Attendance error:', error);
  }
}

/**
 * Check attendance results
 */
async function checkAttendanceResults() {
  try {
    const response = await fetch('/api/attendance/history');
    const data = await response.json();

    if (data.success && data.history.length > 0) {
      const latest = data.history[data.history.length - 1];
      displayResults(latest);
    } else {
      // Still processing, check again
      progressText.textContent = 'Vẫn đang xử lý...';
      setTimeout(checkAttendanceResults, 3000);
    }
  } catch (error) {
    console.error('Error checking results:', error);
    setTimeout(checkAttendanceResults, 3000);
  }
}

/**
 * Display attendance results
 */
function displayResults(historyEntry) {
  progressSection.style.display = 'none';
  resultsSection.style.display = 'block';

  let html = '';

  if (historyEntry.error) {
    html = `
      <div class="result-item failed">
        <div class="result-icon">❌</div>
        <div class="result-details">
          <div class="result-username">Lỗi</div>
          <div class="result-message">${historyEntry.error}</div>
        </div>
      </div>
    `;
  } else {
    // Summary
    const summary = historyEntry.summary;
    html += `
      <div class="info-box">
        <p><strong>Tổng số:</strong> ${summary.total}</p>
        <p><strong>Thành công:</strong> <span style="color: var(--success);">${summary.success}</span></p>
        <p><strong>Thất bại:</strong> <span style="color: var(--danger);">${summary.failed}</span></p>
        <p><strong>Thời gian:</strong> ${summary.duration}s</p>
      </div>
    `;

    // Individual results
    historyEntry.accounts.forEach(account => {
      const cssClass = account.success ? 'success' : 'failed';
      const icon = account.success ? '✅' : '❌';

      html += `
        <div class="result-item ${cssClass}">
          <div class="result-icon">${icon}</div>
          <div class="result-details">
            <div class="result-username">${account.username}</div>
            <div class="result-message">${account.success ? account.message : account.error}</div>
          </div>
        </div>
      `;
    });
  }

  results.innerHTML = html;
  resultsSection.scrollIntoView({ behavior: 'smooth' });

  showToast('Hoàn thành điểm danh!', 'success');
}

/**
 * Reset scanner for new scan
 */
function resetScanner() {
  currentQrUrl = null;
  manualUrlInput.value = '';
  qrInfoSection.style.display = 'none';
  progressSection.style.display = 'none';
  resultsSection.style.display = 'none';

  window.scrollTo({ top: 0, behavior: 'smooth' });

  loadAccountCount(); // Refresh account count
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

// Refresh server status every 30 seconds
setInterval(checkServerHealth, 30000);
