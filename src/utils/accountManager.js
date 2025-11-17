import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../../data');
const ACCOUNTS_FILE = join(DATA_DIR, 'accounts.json');

/**
 * Account Manager
 * Handles loading, saving, and validating account credentials
 */

/**
 * Ensure data directory exists
 */
async function ensureDataDir() {
  if (!existsSync(DATA_DIR)) {
    await mkdir(DATA_DIR, { recursive: true });
  }
}

/**
 * Load accounts from file
 * @returns {Array} Array of account objects
 */
export async function loadAccounts() {
  try {
    await ensureDataDir();

    if (!existsSync(ACCOUNTS_FILE)) {
      console.log('ℹ️  No accounts file found. Creating sample file...');
      await createSampleAccountsFile();
      return [];
    }

    const data = await readFile(ACCOUNTS_FILE, 'utf-8');
    const accounts = JSON.parse(data);

    if (!Array.isArray(accounts)) {
      throw new Error('Accounts file must contain an array');
    }

    // Validate account structure
    const validAccounts = accounts.filter(acc =>
      acc.username && acc.password
    );

    if (validAccounts.length !== accounts.length) {
      console.warn(`⚠️  Filtered out ${accounts.length - validAccounts.length} invalid accounts`);
    }

    return validAccounts;
  } catch (error) {
    console.error('❌ Error loading accounts:', error.message);
    return [];
  }
}

/**
 * Save accounts to file
 * @param {Array} accounts - Array of account objects
 */
export async function saveAccounts(accounts) {
  try {
    await ensureDataDir();

    const data = JSON.stringify(accounts, null, 2);
    await writeFile(ACCOUNTS_FILE, data, 'utf-8');

    console.log(`✅ Saved ${accounts.length} accounts to ${ACCOUNTS_FILE}`);
  } catch (error) {
    console.error('❌ Error saving accounts:', error.message);
    throw error;
  }
}

/**
 * Add a new account
 * @param {Object} account - {username, password, note}
 */
export async function addAccount(account) {
  if (!account.username || !account.password) {
    throw new Error('Username and password are required');
  }

  const accounts = await loadAccounts();

  // Check if account already exists
  const exists = accounts.some(acc => acc.username === account.username);
  if (exists) {
    throw new Error(`Account ${account.username} already exists`);
  }

  accounts.push({
    username: account.username,
    password: account.password,
    note: account.note || '',
    createdAt: new Date().toISOString()
  });

  await saveAccounts(accounts);
  console.log(`✅ Added account: ${account.username}`);
}

/**
 * Remove an account
 * @param {string} username - Username to remove
 */
export async function removeAccount(username) {
  const accounts = await loadAccounts();
  const filtered = accounts.filter(acc => acc.username !== username);

  if (filtered.length === accounts.length) {
    throw new Error(`Account ${username} not found`);
  }

  await saveAccounts(filtered);
  console.log(`✅ Removed account: ${username}`);
}

/**
 * List all accounts (without passwords)
 * @returns {Array}
 */
export async function listAccounts() {
  const accounts = await loadAccounts();
  return accounts.map(acc => ({
    username: acc.username,
    note: acc.note || '',
    createdAt: acc.createdAt || 'N/A'
  }));
}

/**
 * Create sample accounts file
 */
async function createSampleAccountsFile() {
  const sampleAccounts = [
    {
      username: 'user1@vgu.edu.vn',
      password: 'your_password_here',
      note: 'Sample account 1',
      createdAt: new Date().toISOString()
    },
    {
      username: 'user2@vgu.edu.vn',
      password: 'your_password_here',
      note: 'Sample account 2',
      createdAt: new Date().toISOString()
    }
  ];

  await saveAccounts(sampleAccounts);
  console.log(`\n📝 Created sample accounts file at: ${ACCOUNTS_FILE}`);
  console.log('⚠️  Please edit this file with your actual credentials!\n');
}

/**
 * Validate account credentials format
 * @param {Object} account
 * @returns {boolean}
 */
export function validateAccount(account) {
  if (!account || typeof account !== 'object') {
    return false;
  }

  if (!account.username || typeof account.username !== 'string') {
    return false;
  }

  if (!account.password || typeof account.password !== 'string') {
    return false;
  }

  return true;
}
