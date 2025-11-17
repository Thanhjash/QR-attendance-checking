/**
 * Default configuration for the attendance bot
 */

export default {
  // Browser settings
  browser: {
    headless: false,
    timeout: 30000, // 30 seconds
    executablePath: null, // Set to Chrome path if needed
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--disable-gpu'
    ]
  },

  // Moodle settings
  moodle: {
    baseUrl: 'https://moodle.vgu.edu.vn',
    loginTimeout: 10000,
    navigationTimeout: 30000
  },

  // Retry settings
  retry: {
    maxRetries: 2,
    retryDelay: 2000 // 2 seconds between retries
  },

  // Logging
  logging: {
    verbose: true,
    saveToFile: false,
    logFile: 'attendance.log'
  },

  // Account validation
  validation: {
    requireEmailFormat: false,
    minPasswordLength: 1
  }
};
