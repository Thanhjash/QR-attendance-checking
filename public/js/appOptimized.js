/**
 * Optimized App with Real-time Progress
 *
 * Features:
 * - Server-Sent Events (SSE) for live updates
 * - Real-time progress notifications
 * - Fallback retry mechanism
 * - Desktop notifications
 */

let html5QrCode = null;
let currentQrUrl = null;
let eventSource = null;
let currentResults = null;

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
const retryFailedBtn = document.getElementById('retryFailed');
const accountCount = document.getElementById('accountCount');
const serverStatus = document.getElementById('serverStatus');

// Progress tracking
let totalAccounts = 0;
let completedAccounts = 0;
let failedAccountsList = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  checkServerHealth();
  loadAccountCount();
  connectSSE();

  // Request notification permission
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  // Event listeners
  startScannerBtn.addEventListener('click', startScanning);
  stopScannerBtn.addEventListener('click', stopScanning);
  submitManualUrlBtn.addEventListener('click', handleManualUrl);
  startAttendanceBtn.addEventListener('click', startAttendance);
  scanAgainBtn.addEventListener('click', resetScanner);

  if (retryFailedBtn) {
    retryFailedBtn.addEventListener('click', retryFailed);
  }

  manualUrlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleManualUrl();
  });
});

/**
 * Connect to SSE for real-time updates
 */
function connectSSE() {
  if (eventSource) {
    eventSource.close();
  }

  eventSource = new EventSource('/api/attendance/stream');

  eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    handleSSEEvent(data);
  };

  eventSource.onerror = (error) => {
    console.error('SSE error:', error);
    // Reconnect after 5 seconds
    setTimeout(connectSSE, 5000);
  };
}

/**
 * Handle SSE events
 */
function handleSSEEvent(data) {
  const { type } = data;

  console.log('SSE Event:', type, data);

  switch (type) {
    case 'connected':
      console.log('✅ Connected to real-time stream');
      break;

    case 'started':
      totalAccounts = data.total;
      completedAccounts = 0;
      failedAccountsList = [];
      updateProgress(`Starting attendance for ${data.total} accounts...`);
      break;

    case 'account_started':
      updateProgress(`[${data.index}/${totalAccounts}] Processing ${data.username}...`);
      break;

    case 'account_login':
      updateProgress(`[${data.index}/${totalAccounts}] Logging in ${data.username}...`);
      break;

    case 'account_success':
      completedAccounts++;
      updateProgress(`[${data.index}/${totalAccounts}] ✅ ${data.username} - Success (${data.duration}s)`);
      showMiniNotification(`✅ ${data.username}`, 'success');
      break;

    case 'account_failed':
      completedAccounts++;
      failedAccountsList.push(data.username);
      updateProgress(`[${data.index}/${totalAccounts}] ❌ ${data.username} - Failed`);
      showMiniNotification(`❌ ${data.username}`, 'error');
      break;

    case 'completed':
      handleCompletion(data);
      break;

    case 'retry_started':
      totalAccounts = data.count;
      completedAccounts = 0;
      updateProgress(`Retrying ${data.count} failed accounts...`);
      break;

    case 'error':
      handleError(data);
      break;
  }
}

/**
 * Update progress text
 */
function updateProgress(text) {
  if (progressText) {
    progressText.textContent = text;
  }
}

/**
 * Show mini notification (toast)
 */
function showMiniNotification(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast-mini ${type}`;
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    top: ${20 + (document.querySelectorAll('.toast-mini').length * 60)}px;
    right: 20px;
    padding: 10px 15px;
    background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
    color: white;
    border-radius: 5px;
    font-size: 14px;
    z-index: 10000;
    animation: slideInRight 0.3s ease;
    max-width: 300px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideOutRight 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/**
 * Handle completion
 */
function handleCompletion(data) {
  currentResults = data;

  // Hide progress, show results
  progressSection.style.display = 'none';
  resultsSection.style.display = 'block';

  // Display results
  displayResults(data);

  // Desktop notification
  showDesktopNotification('Attendance Completed!',
    `Success: ${data.success}/${data.results.length} | Duration: ${data.duration}s`);

  // Sound (optional)
  playCompletionSound();
}

/**
 * Handle error
 */
function handleError(data) {
  progressSection.style.display = 'none';
  showToast(`Error: ${data.error}`, 'error');
}

/**
 * Display results
 */
function displayResults(data) {
  let html = '';

  // Summary
  html += `
    <div class="results-summary">
      <div class="summary-item success-bg">
        <div class="summary-number">${data.success}</div>
        <div class="summary-label">Success</div>
      </div>
      <div class="summary-item failed-bg">
        <div class="summary-number">${data.failed}</div>
        <div class="summary-label">Failed</div>
      </div>
      <div class="summary-item info-bg">
        <div class="summary-number">${data.duration}s</div>
        <div class="summary-label">Duration</div>
      </div>
    </div>
  `;

  // Individual results
  data.results.forEach((result, index) => {
    const cssClass = result.success ? 'success' : 'failed';
    const icon = result.success ? '✅' : '❌';

    html += `
      <div class="result-item ${cssClass}">
        <div class="result-icon">${icon}</div>
        <div class="result-details">
          <div class="result-username">${result.username}</div>
          <div class="result-message">
            ${result.success ? result.message : result.error}
            ${result.duration ? ` (${result.duration}s)` : ''}
          </div>
        </div>
      </div>
    `;
  });

  // Retry button if there are failures
  if (data.failed > 0) {
    html += `
      <div style="margin-top: 20px;">
        <button id="retryFailedBtn" class="btn btn-warning btn-large">
          <span class="icon">🔄</span> Retry ${data.failed} Failed Accounts
        </button>
        <p style="margin-top: 10px; color: #666; font-size: 14px;">
          ⚠️ Scan new QR code first, then click retry
        </p>
      </div>
    `;
  }

  results.innerHTML = html;

  // Add retry button listener
  const retryBtn = document.getElementById('retryFailedBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      // Prompt for new QR
      const newQr = prompt('Paste new QR URL (or scan again):');
      if (newQr) {
        retryFailedWithUrl(newQr);
      } else {
        showToast('Please scan new QR code first', 'error');
      }
    });
  }

  resultsSection.scrollIntoView({ behavior: 'smooth' });
}

/**
 * Retry failed accounts
 */
async function retryFailedWithUrl(qrUrl) {
  try {
    const response = await fetch('/api/attendance/retry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrUrl })
    });

    const data = await response.json();

    if (data.success) {
      // Show progress again
      resultsSection.style.display = 'none';
      progressSection.style.display = 'block';
      updateProgress(`Retrying ${data.count} failed accounts...`);
      showToast('Retry started!', 'success');
    } else {
      showToast(data.error, 'error');
    }
  } catch (error) {
    showToast('Error retrying: ' + error.message, 'error');
  }
}

/**
 * Show desktop notification
 */
function showDesktopNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: '/icon.png', // Add icon if available
      badge: '/badge.png'
    });
  }
}

/**
 * Play completion sound
 */
function playCompletionSound() {
  try {
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSyCz/LZiTYIFmWy6+qoVxQJQp7e87BjHAU2idb0zo05CRhs' +
      'u+3mnVAMDlOk5O+yYBsGNIvR6c2LOAkTYbrm66hVFQlGnuPwtmMcBjiP1/PMeSwFJHfH8N2RQAUU');
    audio.play().catch(() => {}); // Ignore errors
  } catch (e) {
    // Silent fail
  }
}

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
      { facingMode: "environment" },
      config,
      onScanSuccess,
      onScanFailure
    );

    startScannerBtn.style.display = 'none';
    stopScannerBtn.style.display = 'block';

    showToast('Camera active! Point at QR code', 'success');
  } catch (error) {
    console.error('Scanner error:', error);
    showToast('Cannot access camera', 'error');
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

      showToast('Camera stopped', 'success');
    } catch (error) {
      console.error('Error stopping scanner:', error);
    }
  }
}

/**
 * QR scan success
 */
function onScanSuccess(decodedText, decodedResult) {
  console.log('QR Scanned:', decodedText);
  stopScanning();
  validateAndShowQR(decodedText);
}

/**
 * QR scan failure (ignore)
 */
function onScanFailure(error) {
  // Ignore
}

/**
 * Handle manual URL
 */
function handleManualUrl() {
  const url = manualUrlInput.value.trim();
  if (!url) {
    showToast('Please enter URL', 'error');
    return;
  }
  validateAndShowQR(url);
}

/**
 * Validate and show QR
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
      showToast('Valid QR code!', 'success');
    } else {
      showToast('Invalid QR code', 'error');
      currentQrUrl = null;
    }
  } catch (error) {
    showToast('Error validating QR', 'error');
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
    <p style="font-size: 12px; color: #666; margin-top: 10px;">
      ⚠️ QR expires in ~15 seconds. Start immediately!
    </p>
  `;

  qrInfoSection.style.display = 'block';
  qrInfoSection.scrollIntoView({ behavior: 'smooth' });
}

/**
 * Start attendance
 */
async function startAttendance() {
  if (!currentQrUrl) {
    showToast('No QR code scanned', 'error');
    return;
  }

  // Hide QR info, show progress
  qrInfoSection.style.display = 'none';
  progressSection.style.display = 'block';
  resultsSection.style.display = 'none';

  updateProgress('Starting...');

  try {
    const response = await fetch('/api/attendance/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        qrUrl: currentQrUrl,
        headless: true
      })
    });

    const data = await response.json();

    if (data.success) {
      updateProgress(`Processing ${data.accountCount} accounts...`);
      showToast('Attendance started!', 'success');
      // SSE will handle progress updates
    } else {
      throw new Error(data.error);
    }
  } catch (error) {
    progressSection.style.display = 'none';
    showToast('Error: ' + error.message, 'error');
  }
}

/**
 * Reset scanner
 */
function resetScanner() {
  currentQrUrl = null;
  currentResults = null;
  manualUrlInput.value = '';
  qrInfoSection.style.display = 'none';
  progressSection.style.display = 'none';
  resultsSection.style.display = 'none';

  window.scrollTo({ top: 0, behavior: 'smooth' });
  loadAccountCount();
}

/**
 * Show toast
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

// Refresh server status
setInterval(checkServerHealth, 30000);

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideInRight {
    from { transform: translateX(400px); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOutRight {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(400px); opacity: 0; }
  }
  .results-summary {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 15px;
    margin-bottom: 20px;
  }
  .summary-item {
    text-align: center;
    padding: 20px;
    border-radius: 10px;
  }
  .success-bg { background: #e8f5e9; }
  .failed-bg { background: #ffebee; }
  .info-bg { background: #e3f2fd; }
  .summary-number {
    font-size: 2rem;
    font-weight: bold;
    margin-bottom: 5px;
  }
  .summary-label {
    font-size: 0.9rem;
    color: #666;
  }
`;
document.head.appendChild(style);
