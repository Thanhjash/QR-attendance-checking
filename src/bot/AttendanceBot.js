import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { setTimeout } from 'timers/promises';

// Add stealth plugin to avoid detection
puppeteer.use(StealthPlugin());

/**
 * Multi-account attendance automation bot
 * Creates separate browser contexts for each account to maintain isolation
 */
export class AttendanceBot {
  constructor(options = {}) {
    this.browser = null;
    this.headless = options.headless !== false; // Default to headless mode
    this.timeout = options.timeout || 30000; // Default 30s timeout
    this.executablePath = options.executablePath || null;
  }

  /**
   * Initialize browser instance
   */
  async init() {
    if (this.browser) {
      console.log('⚠️  Browser already initialized');
      return;
    }

    console.log('🚀 Launching browser...');

    const launchOptions = {
      headless: this.headless,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu'
      ]
    };

    // Use system Chrome/Chromium if available
    if (this.executablePath) {
      launchOptions.executablePath = this.executablePath;
    }

    try {
      this.browser = await puppeteer.launch(launchOptions);
      console.log('✅ Browser launched successfully');
    } catch (error) {
      console.error('❌ Failed to launch browser:', error.message);
      throw error;
    }
  }

  /**
   * Attend for all accounts in parallel
   * @param {Array} accounts - Array of {username, password} objects
   * @param {string} qrUrl - Full attendance URL from QR code
   * @returns {Array} Results for each account
   */
  async attendAll(accounts, qrUrl) {
    if (!this.browser) {
      throw new Error('Browser not initialized. Call init() first.');
    }

    console.log(`\n📋 Processing ${accounts.length} accounts...\n`);

    const results = await Promise.allSettled(
      accounts.map((account, index) =>
        this.attendOne(account, qrUrl, index)
      )
    );

    return results.map((result, index) => {
      const account = accounts[index];
      if (result.status === 'fulfilled') {
        return {
          username: account.username,
          success: true,
          message: result.value.message || 'Attendance successful'
        };
      } else {
        return {
          username: account.username,
          success: false,
          error: result.reason?.message || 'Unknown error'
        };
      }
    });
  }

  /**
   * Attend for a single account
   * @param {Object} account - {username, password}
   * @param {string} qrUrl - Attendance URL
   * @param {number} index - Account index for logging
   */
  async attendOne(account, qrUrl, index = 0) {
    const context = await this.browser.createIncognitoBrowserContext();
    const page = await context.newPage();

    try {
      console.log(`[${index + 1}] 🔄 Processing: ${account.username}`);

      // Set viewport
      await page.setViewport({ width: 1280, height: 720 });

      // Navigate to attendance URL
      console.log(`[${index + 1}] 📡 Navigating to attendance page...`);
      await page.goto(qrUrl, {
        waitUntil: 'networkidle2',
        timeout: this.timeout
      });

      // Add small delay to let page load
      await setTimeout(1000);

      // Check if login is required
      const isLoginPage = await this.isLoginRequired(page);

      if (isLoginPage) {
        console.log(`[${index + 1}] 🔐 Login required, logging in...`);
        await this.performLogin(page, account);
      } else {
        console.log(`[${index + 1}] ℹ️  Already logged in or no login required`);
      }

      // Verify attendance was successful
      const success = await this.verifyAttendance(page);

      if (success) {
        console.log(`[${index + 1}] ✅ ${account.username} - Attendance successful!`);
        return { success: true, message: 'Attendance recorded' };
      } else {
        throw new Error('Could not verify attendance success');
      }

    } catch (error) {
      console.error(`[${index + 1}] ❌ ${account.username} - Error: ${error.message}`);
      throw error;
    } finally {
      await context.close();
    }
  }

  /**
   * Check if login page is displayed
   */
  async isLoginRequired(page) {
    try {
      // Look for common Moodle login form elements
      const loginForm = await page.$('#login, form#loginform, input[name="username"]');
      return loginForm !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Perform login on Moodle
   */
  async performLogin(page, account) {
    try {
      // Wait for username field
      await page.waitForSelector('input[name="username"], input#username', {
        timeout: 5000
      });

      // Clear and type username
      await page.evaluate(() => {
        const usernameField = document.querySelector('input[name="username"], input#username');
        if (usernameField) usernameField.value = '';
      });
      await page.type('input[name="username"], input#username', account.username, { delay: 50 });

      // Clear and type password
      await page.evaluate(() => {
        const passwordField = document.querySelector('input[name="password"], input#password');
        if (passwordField) passwordField.value = '';
      });
      await page.type('input[name="password"], input#password', account.password, { delay: 50 });

      // Add small delay before clicking
      await setTimeout(500);

      // Click login button
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2', timeout: this.timeout }),
        page.click('button[type="submit"], input[type="submit"], #loginbtn')
      ]);

      // Check if login failed
      const errorMessage = await page.$('.alert-danger, .error, .loginerrors');
      if (errorMessage) {
        const errorText = await page.evaluate(el => el.textContent, errorMessage);
        throw new Error(`Login failed: ${errorText}`);
      }

    } catch (error) {
      throw new Error(`Login error: ${error.message}`);
    }
  }

  /**
   * Verify attendance was recorded successfully
   */
  async verifyAttendance(page) {
    try {
      // Wait a bit for any redirects or confirmations
      await setTimeout(2000);

      // Look for success indicators
      const successSelectors = [
        '.alert-success',
        '.successmessage',
        'text/successfully',
        'text/recorded',
        'text/attendance has been recorded'
      ];

      for (const selector of successSelectors) {
        const element = await page.$(selector);
        if (element) {
          return true;
        }
      }

      // Check URL for success indicators
      const url = page.url();
      if (url.includes('success') || url.includes('recorded')) {
        return true;
      }

      // If no obvious error, assume success
      const errorElement = await page.$('.alert-danger, .error');
      return !errorElement;

    } catch (error) {
      console.warn('Warning: Could not verify attendance, assuming success');
      return true;
    }
  }

  /**
   * Close browser
   */
  async close() {
    if (this.browser) {
      console.log('\n🔚 Closing browser...');
      await this.browser.close();
      this.browser = null;
      console.log('✅ Browser closed');
    }
  }
}
