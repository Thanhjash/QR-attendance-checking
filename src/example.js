/**
 * Example: Programmatic usage of AttendanceBot
 *
 * This shows how to use the bot directly without the CLI
 */

import { AttendanceBot } from './bot/AttendanceBot.js';

async function example() {
  // Define accounts
  const accounts = [
    { username: 'user1@vgu.edu.vn', password: 'password1' },
    { username: 'user2@vgu.edu.vn', password: 'password2' },
    { username: 'user3@vgu.edu.vn', password: 'password3' }
  ];

  // QR URL from scanning
  const qrUrl = 'https://moodle.vgu.edu.vn/mod/attendance/attendance.php?qrpass=YAMrGhPDBNBXS04&sessid=3569';

  // Create bot instance
  const bot = new AttendanceBot({
    headless: false,  // Set to true to hide browser window
    timeout: 30000    // 30 seconds timeout
  });

  try {
    // Initialize browser
    console.log('Initializing browser...');
    await bot.init();

    // Start attendance for all accounts
    console.log('Starting attendance process...');
    const results = await bot.attendAll(accounts, qrUrl);

    // Process results
    console.log('\n=== Results ===');
    results.forEach(result => {
      if (result.success) {
        console.log(`✅ ${result.username}: ${result.message}`);
      } else {
        console.log(`❌ ${result.username}: ${result.error}`);
      }
    });

    // Summary
    const successCount = results.filter(r => r.success).length;
    console.log(`\nSuccess: ${successCount}/${results.length}`);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    // Always close browser
    await bot.close();
  }
}

// Run example
example().catch(console.error);
