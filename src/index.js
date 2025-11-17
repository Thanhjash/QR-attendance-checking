#!/usr/bin/env node

import { AttendanceBot } from './bot/AttendanceBot.js';
import { loadAccounts, listAccounts, addAccount, removeAccount } from './utils/accountManager.js';
import { parseQRUrl, isValidAttendanceUrl, formatUrlInfo } from './utils/qrParser.js';
import { createInterface } from 'readline';

/**
 * QR Attendance Multi-Account CLI
 * Main entry point for the application
 */

const rl = createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

function printBanner() {
  console.log(`
╔═══════════════════════════════════════════════════╗
║   QR Attendance Multi-Account Automation Tool    ║
║                                                   ║
║   Automate attendance for multiple accounts      ║
╚═══════════════════════════════════════════════════╝
  `);
}

function printMenu() {
  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Main Menu:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  1. Start Attendance (Scan QR)
  2. List Accounts
  3. Add Account
  4. Remove Account
  5. Test QR URL
  6. Exit
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
}

async function startAttendance() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📸 Start Attendance Process');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Get QR URL
  const qrUrl = await question('Enter QR URL (or paste from clipboard): ');

  if (!qrUrl || !isValidAttendanceUrl(qrUrl)) {
    console.log('❌ Invalid attendance URL!');
    console.log('Expected format: https://moodle.vgu.edu.vn/mod/attendance/attendance.php?qrpass=XXX&sessid=XXX');
    return;
  }

  console.log('\n✅ Valid URL detected!\n');
  console.log(formatUrlInfo(qrUrl));

  // Load accounts
  const accounts = await loadAccounts();

  if (accounts.length === 0) {
    console.log('\n⚠️  No accounts found. Please add accounts first.');
    return;
  }

  console.log(`\n📋 Found ${accounts.length} accounts`);

  // Confirm
  const confirm = await question(`\n⚠️  Proceed with attendance for ${accounts.length} accounts? (y/n): `);

  if (confirm.toLowerCase() !== 'y') {
    console.log('❌ Cancelled');
    return;
  }

  // Ask for headless mode
  const headlessInput = await question('\nRun in headless mode (no browser window)? (y/n, default: n): ');
  const headless = headlessInput.toLowerCase() === 'y';

  // Initialize bot
  const bot = new AttendanceBot({ headless });

  try {
    await bot.init();

    // Start attendance process
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🚀 Starting attendance process...');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    const results = await bot.attendAll(accounts, qrUrl);

    // Print results
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 Results Summary');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    let successCount = 0;
    let failCount = 0;

    results.forEach((result, index) => {
      if (result.success) {
        console.log(`✅ [${index + 1}] ${result.username} - ${result.message}`);
        successCount++;
      } else {
        console.log(`❌ [${index + 1}] ${result.username} - ${result.error}`);
        failCount++;
      }
    });

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`✅ Success: ${successCount} | ❌ Failed: ${failCount} | Total: ${results.length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await bot.close();
  }
}

async function handleListAccounts() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('👥 Registered Accounts');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const accounts = await listAccounts();

  if (accounts.length === 0) {
    console.log('ℹ️  No accounts registered yet.');
    console.log('\nTo add accounts, edit: data/accounts.json');
  } else {
    accounts.forEach((acc, index) => {
      console.log(`[${index + 1}] ${acc.username}`);
      if (acc.note) console.log(`    Note: ${acc.note}`);
      console.log(`    Created: ${acc.createdAt}\n`);
    });
  }
}

async function handleAddAccount() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('➕ Add New Account');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const username = await question('Username: ');
  const password = await question('Password: ');
  const note = await question('Note (optional): ');

  try {
    await addAccount({ username, password, note });
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function handleRemoveAccount() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('➖ Remove Account');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  await handleListAccounts();

  const username = await question('\nEnter username to remove: ');

  try {
    await removeAccount(username);
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function testQRUrl() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🧪 Test QR URL');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const url = await question('Enter QR URL: ');

  const parsed = parseQRUrl(url);

  if (parsed.valid) {
    console.log('\n✅ Valid attendance URL!\n');
    console.log(formatUrlInfo(url));
  } else {
    console.log('\n❌ Invalid URL!');
    if (parsed.error) {
      console.log(`Error: ${parsed.error}`);
    }
  }
}

async function main() {
  printBanner();

  let running = true;

  while (running) {
    printMenu();

    const choice = await question('Select an option (1-6): ');

    switch (choice.trim()) {
      case '1':
        await startAttendance();
        break;
      case '2':
        await handleListAccounts();
        break;
      case '3':
        await handleAddAccount();
        break;
      case '4':
        await handleRemoveAccount();
        break;
      case '5':
        await testQRUrl();
        break;
      case '6':
        console.log('\n👋 Goodbye!\n');
        running = false;
        break;
      default:
        console.log('\n❌ Invalid option. Please try again.');
    }
  }

  rl.close();
  process.exit(0);
}

// Handle errors
process.on('unhandledRejection', (error) => {
  console.error('\n❌ Unhandled error:', error);
  process.exit(1);
});

// Start the application
main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
