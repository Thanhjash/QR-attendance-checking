/**
 * Stress Test & Performance Benchmark
 *
 * Tests web app performance with time constraint:
 * - QR code expires in 15 seconds
 * - Need to complete < 10 seconds
 * - Find optimal batch size
 */

const WEB_APP_URL = 'http://localhost:3001';
const MOCK_SERVER_URL = 'http://localhost:3000';

// Test accounts (matching mock server)
const TEST_ACCOUNTS = [
  { username: 'user1@vgu.edu.vn', password: 'password1', note: 'Test 1' },
  { username: 'user2@vgu.edu.vn', password: 'password2', note: 'Test 2' },
  { username: 'user3@vgu.edu.vn', password: 'password3', note: 'Test 3' },
  { username: 'test@vgu.edu.vn', password: 'test123', note: 'Test 4' },
  // Add more for stress testing
  { username: 'stress1@vgu.edu.vn', password: 'pass1', note: 'Stress 1' },
  { username: 'stress2@vgu.edu.vn', password: 'pass2', note: 'Stress 2' },
  { username: 'stress3@vgu.edu.vn', password: 'pass3', note: 'Stress 3' },
  { username: 'stress4@vgu.edu.vn', password: 'pass4', note: 'Stress 4' },
  { username: 'stress5@vgu.edu.vn', password: 'pass5', note: 'Stress 5' },
  { username: 'stress6@vgu.edu.vn', password: 'pass6', note: 'Stress 6' }
];

/**
 * Get current QR URL from mock server
 */
async function getQRUrl() {
  const response = await fetch(MOCK_SERVER_URL);
  const html = await response.text();

  const qrpassMatch = html.match(/qrpass=([^&"]+)/);
  const sessidMatch = html.match(/sessid=(\d+)/);

  if (qrpassMatch && sessidMatch) {
    return `${MOCK_SERVER_URL}/mod/attendance/attendance.php?qrpass=${qrpassMatch[1]}&sessid=${sessidMatch[1]}`;
  }

  throw new Error('Could not extract QR URL');
}

/**
 * Add accounts to web app
 */
async function setupAccounts(count = 3) {
  console.log(`\n📝 Setting up ${count} test accounts...`);

  const accountsToAdd = TEST_ACCOUNTS.slice(0, count);

  for (const account of accountsToAdd) {
    try {
      const response = await fetch(`${WEB_APP_URL}/api/accounts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(account)
      });

      const data = await response.json();
      if (data.success) {
        console.log(`  ✅ Added: ${account.username}`);
      }
    } catch (error) {
      // Account might already exist, ignore
    }
  }

  console.log(`✅ Accounts setup complete\n`);
}

/**
 * Clear all accounts
 */
async function clearAccounts() {
  try {
    const response = await fetch(`${WEB_APP_URL}/api/accounts`);
    const data = await response.json();

    if (data.success && data.accounts) {
      for (const account of data.accounts) {
        await fetch(`${WEB_APP_URL}/api/accounts/${encodeURIComponent(account.username)}`, {
          method: 'DELETE'
        });
      }
    }
  } catch (error) {
    // Ignore errors
  }
}

/**
 * Test attendance process
 */
async function testAttendance(accountCount, label) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`🧪 TEST: ${label} (${accountCount} accounts)`);
  console.log(`${'='.repeat(70)}\n`);

  // Setup accounts
  await clearAccounts();
  await setupAccounts(accountCount);

  // Get QR URL
  const qrUrl = await getQRUrl();
  console.log(`📱 QR URL: ${qrUrl}\n`);

  // Start timer
  const startTime = Date.now();

  console.log(`⏱️  Starting timer...`);
  console.log(`🚀 Starting attendance process...\n`);

  // Call attendance API
  const response = await fetch(`${WEB_APP_URL}/api/attendance/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      qrUrl,
      headless: true
    })
  });

  const result = await response.json();

  if (!result.success) {
    console.error(`❌ Failed to start: ${result.error}`);
    return null;
  }

  console.log(`✅ Process started (${accountCount} accounts)`);
  console.log(`⏳ Waiting for completion...\n`);

  // Poll for results (wait for completion)
  let completed = false;
  let attempts = 0;
  const maxAttempts = 30; // 30 seconds max

  while (!completed && attempts < maxAttempts) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    attempts++;

    // Check history for completion
    const historyResponse = await fetch(`${WEB_APP_URL}/api/attendance/history`);
    const historyData = await historyResponse.json();

    if (historyData.success && historyData.history.length > 0) {
      const latest = historyData.history[historyData.history.length - 1];

      if (latest.summary) {
        completed = true;

        const endTime = Date.now();
        const duration = (endTime - startTime) / 1000;

        // Print results
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        console.log(`📊 RESULTS`);
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

        console.log(`⏱️  Total Time: ${duration.toFixed(2)}s`);
        console.log(`✅ Success: ${latest.summary.success}`);
        console.log(`❌ Failed: ${latest.summary.failed}`);
        console.log(`📝 Total: ${latest.summary.total}`);
        console.log(`🚀 Avg per account: ${(duration / accountCount).toFixed(2)}s\n`);

        // Check if under 10 seconds
        if (duration < 10) {
          console.log(`✅ ✨ PASSED - Under 10 seconds! ✨`);
        } else if (duration < 15) {
          console.log(`⚠️  WARNING - Under 15s but over 10s`);
        } else {
          console.log(`❌ FAILED - Over 15 seconds (QR expired!)`);
        }

        return {
          accountCount,
          duration,
          success: latest.summary.success,
          failed: latest.summary.failed,
          avgPerAccount: duration / accountCount,
          passCriteria: duration < 10
        };
      }
    }

    process.stdout.write(`  [${attempts}s] Waiting...\r`);
  }

  console.log(`\n❌ Timeout after ${attempts}s\n`);
  return null;
}

/**
 * API Load Test - Concurrent requests
 */
async function testConcurrentAPI(requestCount) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`🔥 API LOAD TEST: ${requestCount} concurrent requests`);
  console.log(`${'='.repeat(70)}\n`);

  const startTime = Date.now();

  const requests = Array(requestCount).fill(null).map(async (_, i) => {
    const start = Date.now();

    try {
      const response = await fetch(`${WEB_APP_URL}/api/health`);
      const data = await response.json();
      const duration = Date.now() - start;

      return {
        success: data.status === 'ok',
        duration,
        requestNumber: i + 1
      };
    } catch (error) {
      return {
        success: false,
        duration: Date.now() - start,
        requestNumber: i + 1,
        error: error.message
      };
    }
  });

  const results = await Promise.all(requests);
  const endTime = Date.now();
  const totalDuration = (endTime - startTime) / 1000;

  const successCount = results.filter(r => r.success).length;
  const failCount = results.length - successCount;
  const avgDuration = results.reduce((sum, r) => sum + r.duration, 0) / results.length;

  console.log(`Total Time: ${totalDuration.toFixed(2)}s`);
  console.log(`Success: ${successCount}/${requestCount}`);
  console.log(`Failed: ${failCount}`);
  console.log(`Avg Response Time: ${avgDuration.toFixed(0)}ms`);
  console.log(`Requests/sec: ${(requestCount / totalDuration).toFixed(2)}\n`);

  return {
    requestCount,
    totalDuration,
    successCount,
    avgDuration
  };
}

/**
 * Main stress test runner
 */
async function runStressTests() {
  console.log(`
╔══════════════════════════════════════════════════════════════════╗
║           🧪 QR Attendance Stress Test Suite                     ║
║                                                                   ║
║  Constraint: QR code expires in 15 seconds                       ║
║  Target: Complete attendance in < 10 seconds                     ║
╚══════════════════════════════════════════════════════════════════╝
  `);

  const results = [];

  try {
    // Test 1: Single account (baseline)
    const test1 = await testAttendance(1, 'Baseline - 1 Account');
    if (test1) results.push(test1);

    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 2: 2 accounts
    const test2 = await testAttendance(2, '2 Accounts (Safe batch)');
    if (test2) results.push(test2);

    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 3: 3 accounts
    const test3 = await testAttendance(3, '3 Accounts (Recommended batch)');
    if (test3) results.push(test3);

    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 4: 5 accounts
    const test4 = await testAttendance(5, '5 Accounts (Risky)');
    if (test4) results.push(test4);

    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 5: API load test
    await testConcurrentAPI(10);
    await testConcurrentAPI(50);
    await testConcurrentAPI(100);

    // Print summary
    console.log(`\n\n${'='.repeat(70)}`);
    console.log(`📊 SUMMARY & RECOMMENDATIONS`);
    console.log(`${'='.repeat(70)}\n`);

    console.log(`Test Results:\n`);

    results.forEach((result, i) => {
      const status = result.passCriteria ? '✅ PASS' : '❌ FAIL';
      console.log(`  ${i + 1}. ${result.accountCount} accounts: ${result.duration.toFixed(2)}s ${status}`);
    });

    // Find optimal batch size
    const passedTests = results.filter(r => r.passCriteria);
    const optimalBatch = passedTests.length > 0
      ? Math.max(...passedTests.map(r => r.accountCount))
      : 1;

    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`💡 RECOMMENDATIONS:\n`);
    console.log(`  ✅ Optimal batch size: ${optimalBatch} accounts`);
    console.log(`  ⏱️  Expected time: ${results.find(r => r.accountCount === optimalBatch)?.duration.toFixed(2) || 'N/A'}s`);
    console.log(`  🎯 Strategy: Process accounts in batches of ${optimalBatch}`);

    if (optimalBatch < 3) {
      console.log(`\n  ⚠️  WARNING: Small batch size!`);
      console.log(`     Consider optimizing bot timeouts or using faster connection`);
    }

    console.log(`\n  📝 For 10 accounts:`);
    const batches = Math.ceil(10 / optimalBatch);
    const estimatedTime = batches * (results.find(r => r.accountCount === optimalBatch)?.duration || 5);
    console.log(`     - Need ${batches} batches`);
    console.log(`     - Estimated total time: ${estimatedTime.toFixed(2)}s`);

    if (estimatedTime > 15) {
      console.log(`     - ❌ Will exceed QR expiry! Consider reducing accounts.`);
    } else if (estimatedTime > 10) {
      console.log(`     - ⚠️  May be tight! Use with caution.`);
    } else {
      console.log(`     - ✅ Safe within time limit!`);
    }

    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

  } catch (error) {
    console.error(`\n❌ Test error: ${error.message}`);
    console.error(error.stack);
  }

  console.log(`\n✅ Stress test completed!\n`);
}

// Run tests
runStressTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
