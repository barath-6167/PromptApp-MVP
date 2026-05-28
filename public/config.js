// For native iOS/Android builds, set this to your deployed backend URL.
// Local web testing can keep this empty because Express serves /api/generate.
// Example for phone-on-Wi-Fi testing: window.PROMPTPILOT_API_BASE = "http://192.168.1.25:5173";
window.PROMPTPILOT_API_BASE = window.PROMPTPILOT_API_BASE || '';

// Redirect desktop browsers to the web studio.
if (window.innerWidth > 640 && !window.location.pathname.startsWith('/web')) {
  window.location.replace('/web/');
}
