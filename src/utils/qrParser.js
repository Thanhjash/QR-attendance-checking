/**
 * Parse and validate QR attendance URL
 */

/**
 * Parse QR URL and extract parameters
 * @param {string} url - Full URL from QR code
 * @returns {Object} Parsed URL components
 */
export function parseQRUrl(url) {
  try {
    const urlObj = new URL(url);

    // Extract query parameters
    const qrpass = urlObj.searchParams.get('qrpass');
    const sessid = urlObj.searchParams.get('sessid');

    return {
      valid: !!(qrpass && sessid),
      url: url,
      host: urlObj.hostname,
      qrpass: qrpass,
      sessid: sessid,
      params: {
        qrpass,
        sessid
      }
    };
  } catch (error) {
    return {
      valid: false,
      error: error.message
    };
  }
}

/**
 * Validate if URL is a Moodle attendance URL
 * @param {string} url - URL to validate
 * @returns {boolean}
 */
export function isValidAttendanceUrl(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }

  try {
    const urlObj = new URL(url);

    // Check if it's a Moodle attendance URL
    const isMoodle = urlObj.pathname.includes('attendance');
    const hasRequiredParams = urlObj.searchParams.has('qrpass') &&
                             urlObj.searchParams.has('sessid');

    return isMoodle && hasRequiredParams;
  } catch (error) {
    return false;
  }
}

/**
 * Extract QR parameters from URL
 * @param {string} url - QR URL
 * @returns {Object|null}
 */
export function extractQRParams(url) {
  const parsed = parseQRUrl(url);

  if (!parsed.valid) {
    return null;
  }

  return {
    qrpass: parsed.qrpass,
    sessid: parsed.sessid
  };
}

/**
 * Format URL info for display
 * @param {string} url - QR URL
 * @returns {string}
 */
export function formatUrlInfo(url) {
  const parsed = parseQRUrl(url);

  if (!parsed.valid) {
    return '❌ Invalid URL';
  }

  return `
📍 Host: ${parsed.host}
🔑 QR Pass: ${parsed.qrpass}
📝 Session ID: ${parsed.sessid}
  `.trim();
}
