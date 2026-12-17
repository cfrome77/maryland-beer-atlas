export const CONNECTION_STATE_ATTRIBUTE = 'data-connection';

/**
 * Runs before paint so the offline banner is correct even when a cached page
 * is served without hydration.
 */
export const CONNECTION_STATE_SCRIPT = `(function () {
  var root = document.documentElement;
  function update() {
    root.setAttribute('${CONNECTION_STATE_ATTRIBUTE}', navigator.onLine ? 'online' : 'offline');
  }
  update();
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
})();`;
