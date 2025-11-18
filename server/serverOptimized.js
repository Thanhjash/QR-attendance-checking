/**
 * Optimized Server with Real-time Progress
 *
 * Features:
 * - Server-Sent Events (SSE) for real-time updates
 * - Optimized bot (6-10 accounts in <15s)
 * - Fallback retry mechanism
 * - Failed accounts tracking
 */

import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { AttendanceBotOptimized } from '../src/bot/AttendanceBotOptimized.js';
import { loadAccounts, saveAccounts, addAccount as addAccountUtil, removeAccount as removeAccountUtil } from '../src/utils/accountManager.js';
import { isValidAttendanceUrl, parseQRUrl } from '../src/utils/qrParser.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(join(__dirname, '../public')));

// SSE clients
const sseClients = [];

// In-memory storage
const attendanceHistory = [];
let currentBot = null;
let currentSession = null;

// Ensure data directory
async function ensureDataDir() {
  const dataDir = join(__dirname, '../data');
  if (!existsSync(dataDir)) {
    await mkdir(dataDir, { recursive: true });
  }
}

/**
 * SSE endpoint for real-time progress
 */
app.get('/api/attendance/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  // Add client
  sseClients.push(res);

  // Remove on disconnect
  req.on('close', () => {
    const index = sseClients.indexOf(res);
    if (index > -1) {
      sseClients.splice(index, 1);
    }
  });

  // Send initial connection message
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
});

/**
 * Broadcast to all SSE clients
 */
function broadcast(event, data) {
  const message = `data: ${JSON.stringify({ type: event, ...data })}\n\n`;
  sseClients.forEach(client => {
    try {
      client.write(message);
    } catch (error) {
      // Client disconnected
    }
  });
}

/**
 * API Routes
 */

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    botActive: currentBot !== null,
    sessionActive: currentSession !== null
  });
});

// Get accounts
app.get('/api/accounts', async (req, res) => {
  try {
    const accounts = await loadAccounts();
    const safeAccounts = accounts.map(acc => ({
      username: acc.username,
      note: acc.note || '',
      createdAt: acc.createdAt
    }));
    res.json({ success: true, accounts: safeAccounts });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add account
app.post('/api/accounts', async (req, res) => {
  try {
    const { username, password, note } = req.body;
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password are required'
      });
    }
    await addAccountUtil({ username, password, note });
    res.json({ success: true, message: 'Account added successfully' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Delete account
app.delete('/api/accounts/:username', async (req, res) => {
  try {
    const { username } = req.params;
    await removeAccountUtil(decodeURIComponent(username));
    res.json({ success: true, message: 'Account removed successfully' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Validate QR
app.post('/api/validate-qr', (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ success: false, error: 'URL is required' });
    }
    const isValid = isValidAttendanceUrl(url);
    const parsed = parseQRUrl(url);
    res.json({ success: true, valid: isValid, info: parsed });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Start attendance - OPTIMIZED
app.post('/api/attendance/start', async (req, res) => {
  try {
    const { qrUrl, headless = true } = req.body;

    if (!qrUrl) {
      return res.status(400).json({ success: false, error: 'QR URL is required' });
    }

    if (!isValidAttendanceUrl(qrUrl)) {
      return res.status(400).json({ success: false, error: 'Invalid attendance URL' });
    }

    // Load accounts
    const accounts = await loadAccounts();

    if (accounts.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No accounts found'
      });
    }

    // Create session
    const sessionId = Date.now().toString();
    currentSession = {
      sessionId,
      qrUrl,
      accounts: accounts.length,
      startTime: Date.now(),
      status: 'running'
    };

    // Return immediately
    res.json({
      success: true,
      message: 'Attendance process started',
      accountCount: accounts.length,
      sessionId
    });

    // Process in background
    processAttendanceOptimized(qrUrl, accounts, headless, sessionId);

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Retry failed accounts
app.post('/api/attendance/retry', async (req, res) => {
  try {
    const { qrUrl } = req.body;

    if (!qrUrl) {
      return res.status(400).json({ success: false, error: 'QR URL is required' });
    }

    if (!currentBot || !currentBot.getFailedAccounts) {
      return res.status(400).json({
        success: false,
        error: 'No active session or no failed accounts'
      });
    }

    const failedAccounts = currentBot.getFailedAccounts();

    if (failedAccounts.length === 0) {
      return res.json({
        success: true,
        message: 'No failed accounts to retry'
      });
    }

    res.json({
      success: true,
      message: `Retrying ${failedAccounts.length} failed accounts`,
      count: failedAccounts.length
    });

    // Retry in background
    broadcast('retry_started', {
      count: failedAccounts.length,
      message: `Retrying ${failedAccounts.length} failed accounts`
    });

    const results = await currentBot.retryFailed(qrUrl);

    // Update history
    attendanceHistory.push({
      sessionId: Date.now().toString(),
      timestamp: new Date().toISOString(),
      qrUrl,
      isRetry: true,
      accounts: results.results,
      summary: {
        total: results.retried,
        success: results.results.filter(r => r.success).length,
        failed: results.results.filter(r => !r.success).length
      }
    });

  } catch (error) {
    broadcast('error', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get history
app.get('/api/attendance/history', (req, res) => {
  res.json({
    success: true,
    history: attendanceHistory.slice(-50)
  });
});

// Clear history
app.delete('/api/attendance/history', (req, res) => {
  attendanceHistory.length = 0;
  res.json({ success: true, message: 'History cleared' });
});

// Get current session status
app.get('/api/attendance/status', (req, res) => {
  res.json({
    success: true,
    session: currentSession
  });
});

/**
 * Background attendance processing - OPTIMIZED
 */
async function processAttendanceOptimized(qrUrl, accounts, headless, sessionId) {
  const startTime = Date.now();
  const qrInfo = parseQRUrl(qrUrl);

  console.log(`\n${'='.repeat(60)}`);
  console.log(`🎯 Starting OPTIMIZED attendance process`);
  console.log(`Session ID: ${sessionId}`);
  console.log(`QR URL: ${qrUrl}`);
  console.log(`Accounts: ${accounts.length}`);
  console.log(`${'='.repeat(60)}\n`);

  try {
    // Initialize optimized bot with progress callback
    const bot = new AttendanceBotOptimized({
      headless,
      timeout: 8000, // 8 second timeout
      executablePath: process.env.CHROME_PATH || null,
      onProgress: (event, data) => {
        // Broadcast progress to all connected clients
        broadcast(event, data);

        // Log to console
        console.log(`[${event}]`, data);
      }
    });

    currentBot = bot;
    await bot.init();

    // Broadcast start
    broadcast('started', {
      sessionId,
      total: accounts.length,
      qrInfo
    });

    // Run attendance (all parallel)
    const results = await bot.attendAll(accounts, qrUrl);

    // Close bot
    await bot.close();

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    // Count results
    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;

    // Save to history
    const historyEntry = {
      sessionId,
      timestamp: new Date().toISOString(),
      qrUrl,
      qrInfo,
      accounts: results,
      summary: {
        total: results.length,
        success: successCount,
        failed: failCount,
        duration: parseFloat(duration)
      }
    };

    attendanceHistory.push(historyEntry);

    // Update session
    currentSession.status = 'completed';
    currentSession.endTime = Date.now();
    currentSession.duration = parseFloat(duration);

    // Broadcast completion
    broadcast('completed', {
      sessionId,
      success: successCount,
      failed: failCount,
      duration: parseFloat(duration),
      results
    });

    console.log(`\n${'='.repeat(60)}`);
    console.log(`✅ Attendance completed`);
    console.log(`Success: ${successCount}/${results.length}`);
    console.log(`Duration: ${duration}s`);
    console.log(`${'='.repeat(60)}\n`);

    // Cleanup
    currentBot = null;
    setTimeout(() => {
      currentSession = null;
    }, 60000); // Keep session for 1 minute

  } catch (error) {
    console.error('❌ Attendance process error:', error);

    if (currentBot) {
      await currentBot.close();
      currentBot = null;
    }

    // Broadcast error
    broadcast('error', {
      sessionId,
      error: error.message
    });

    // Save error to history
    attendanceHistory.push({
      sessionId,
      timestamp: new Date().toISOString(),
      qrUrl,
      error: error.message,
      summary: {
        total: accounts.length,
        success: 0,
        failed: accounts.length,
        duration: ((Date.now() - startTime) / 1000).toFixed(2)
      }
    });

    currentSession = null;
  }
}

/**
 * Start server
 */
async function startServer() {
  await ensureDataDir();

  app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║   🚀 OPTIMIZED QR Attendance Web App - Running          ║
╚══════════════════════════════════════════════════════════╝

📡 Local: http://localhost:${PORT}
🌐 Network: http://<your-ip>:${PORT}

⚡ OPTIMIZATIONS:
  • Parallel processing (6-10 accounts)
  • Fast navigation (networkidle0)
  • Reduced timeouts (8s)
  • Real-time progress (SSE)
  • Fallback retry mechanism
  • Live notifications

🎯 TARGET: 6-10 accounts in < 10 seconds

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💡 Next steps:
  1. Setup Ngrok: ngrok http ${PORT}
  2. Open on phone
  3. Scan QR → Auto-attend!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Press Ctrl+C to stop
    `);
  });
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n\n👋 Shutting down server...');

  if (currentBot) {
    console.log('🔄 Closing active bot...');
    await currentBot.close();
  }

  process.exit(0);
});

startServer();
