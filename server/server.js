/**
 * Main Server - Web App + API
 *
 * Provides:
 * - Web interface for QR scanning
 * - REST API for attendance automation
 * - Account management
 * - History tracking
 */

import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { AttendanceBot } from '../src/bot/AttendanceBot.js';
import { loadAccounts, saveAccounts, addAccount as addAccountUtil, removeAccount as removeAccountUtil } from '../src/utils/accountManager.js';
import { isValidAttendanceUrl, parseQRUrl } from '../src/utils/qrParser.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(join(__dirname, '../public')));

// In-memory storage for attendance history
const attendanceHistory = [];
let currentBot = null;

// Ensure data directory exists
async function ensureDataDir() {
  const dataDir = join(__dirname, '../data');
  if (!existsSync(dataDir)) {
    await mkdir(dataDir, { recursive: true });
  }
}

/**
 * API Routes
 */

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    botActive: currentBot !== null
  });
});

// Get all accounts (without passwords)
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

// Validate QR URL
app.post('/api/validate-qr', (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'URL is required'
      });
    }

    const isValid = isValidAttendanceUrl(url);
    const parsed = parseQRUrl(url);

    res.json({
      success: true,
      valid: isValid,
      info: parsed
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Start attendance process
app.post('/api/attendance/start', async (req, res) => {
  try {
    const { qrUrl, headless = true } = req.body;

    if (!qrUrl) {
      return res.status(400).json({
        success: false,
        error: 'QR URL is required'
      });
    }

    if (!isValidAttendanceUrl(qrUrl)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid attendance URL'
      });
    }

    // Load accounts
    const accounts = await loadAccounts();

    if (accounts.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No accounts found. Please add accounts first.'
      });
    }

    // Return immediately, process in background
    res.json({
      success: true,
      message: 'Attendance process started',
      accountCount: accounts.length,
      jobId: Date.now().toString()
    });

    // Process attendance in background
    processAttendance(qrUrl, accounts, headless);

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get attendance history
app.get('/api/attendance/history', (req, res) => {
  res.json({
    success: true,
    history: attendanceHistory.slice(-50) // Last 50 records
  });
});

// Clear history
app.delete('/api/attendance/history', (req, res) => {
  attendanceHistory.length = 0;
  res.json({ success: true, message: 'History cleared' });
});

/**
 * Background attendance processing
 */
async function processAttendance(qrUrl, accounts, headless) {
  const startTime = Date.now();
  const sessionId = startTime.toString();
  const qrInfo = parseQRUrl(qrUrl);

  console.log(`\n${'='.repeat(60)}`);
  console.log(`🎯 Starting attendance process`);
  console.log(`Session ID: ${sessionId}`);
  console.log(`QR URL: ${qrUrl}`);
  console.log(`Accounts: ${accounts.length}`);
  console.log(`Headless: ${headless}`);
  console.log(`${'='.repeat(60)}\n`);

  try {
    // Initialize bot
    const bot = new AttendanceBot({
      headless,
      timeout: 30000,
      executablePath: process.env.CHROME_PATH || null
    });

    currentBot = bot;
    await bot.init();

    // Run attendance
    const results = await bot.attendAll(accounts, qrUrl);

    // Close bot
    await bot.close();
    currentBot = null;

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    // Count success/fail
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

    console.log(`\n${'='.repeat(60)}`);
    console.log(`✅ Attendance completed`);
    console.log(`Success: ${successCount}/${results.length}`);
    console.log(`Duration: ${duration}s`);
    console.log(`${'='.repeat(60)}\n`);

  } catch (error) {
    console.error('❌ Attendance process error:', error);

    if (currentBot) {
      await currentBot.close();
      currentBot = null;
    }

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
║      🎓 QR Attendance Web App - Server Running          ║
╚══════════════════════════════════════════════════════════╝

📡 Local: http://localhost:${PORT}
🌐 Network: http://<your-ip>:${PORT}

📱 Open on your phone to scan QR codes!

Features:
  • QR Scanner với camera
  • Account management
  • Attendance history
  • Real-time processing

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💡 Next steps:
  1. Setup Ngrok: ngrok http ${PORT}
  2. Open Ngrok URL on phone
  3. Scan QR code
  4. Done! ✨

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
