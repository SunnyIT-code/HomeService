/**
 * YOUR SOLUTION - CENTRALIZED API CONFIGURATION
 * 
 * When running with an HTTPS tunnel (Cloudflare Tunnel), paste your active
 * tunnel hostname in API_TUNNEL_URL below:
 * Example: 'https://demo-tunnel.trycloudflare.com'
 * 
 * If API_TUNNEL_URL is empty:
 * - On localhost/127.0.0.1: defaults to direct local backend ('http://localhost:3000' or relative)
 * - Can also be overridden at runtime in browser console via:
 *   localStorage.setItem('API_BASE_URL', 'https://your-tunnel.trycloudflare.com')
 */

(function () {
  // 1. ACTIVE HTTPS TUNNEL URL:
  const API_TUNNEL_URL = 'https://technique-spare-great-weighted.trycloudflare.com';

  // 2. Check localStorage override (useful for testing or dynamic tunnel rotation)
  let base = '';
  try {
    const saved = localStorage.getItem('API_BASE_URL');
    if (saved && saved.trim()) {
      base = saved.trim();
    }
  } catch (e) {
    // localStorage not accessible
  }

  // 3. Fallback to API_TUNNEL_URL if no localStorage override
  if (!base && API_TUNNEL_URL && API_TUNNEL_URL.trim()) {
    base = API_TUNNEL_URL.trim();
  }

  // 4. If running locally and no tunnel configured, relative path or localhost works directly
  if (!base && typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      base = '';
    }
  }

  // Sanitize: strip trailing slash and trailing '/api'
  base = base.replace(/\/+$/, '');
  if (base.endsWith('/api')) {
    base = base.slice(0, -4);
  }

  window.API_BASE_URL = base;

  /**
   * Helper function to construct absolute API URLs
   * @param {string} endpoint - e.g. '/api/login' or '/login' or 'api/login'
   * @returns {string} - Full URL pointing to tunnel or local backend
   */
  window.apiUrl = function (endpoint) {
    let clean = (endpoint || '').trim();
    if (!clean.startsWith('/')) {
      clean = '/' + clean;
    }
    // Ensure path has /api prefix exactly once
    if (!clean.startsWith('/api/') && clean !== '/api') {
      clean = '/api' + clean;
    }
    return (window.API_BASE_URL || '') + clean;
  };

  /**
   * Safe JSON parser that avoids 'Unexpected token <' errors when server returns HTML
   * @param {Response} response
   * @returns {Promise<any>}
   */
  window.safeParseJson = async function (response) {
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch (err) {
      if (text.trim().startsWith('<') || text.includes('<!DOCTYPE')) {
        throw new Error(
          `Server returned HTML instead of JSON (${response.status} ${response.statusText}). ` +
          `Please check that your backend server and tunnel are running.`
        );
      }
      throw new Error(`Invalid response format from server (${response.status} ${response.statusText}).`);
    }
  };
})();
