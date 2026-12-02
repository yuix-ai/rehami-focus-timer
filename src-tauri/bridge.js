// Injected by Rust into every Rehami window before the page loads.
// Gives the page the same window.focusApi the Electron version had, so the UI code stays unchanged.
(() => {
  const cfg = window.__REHAMI_CFG__ || {};
  const T = () => window.__TAURI__;
  const inv = (cmd, args) => T().core.invoke(cmd, args || {});
  const on = (ev, cb) => { T().event.listen(ev, e => cb(e.payload)); };
  const clockOffset = cfg.now ? (Date.parse(cfg.now) - Date.now()) || 0 : 0;

  window.focusApi = {
    fast: !!cfg.fast,
    boot: !!cfg.boot,
    clockOffset,
    getSettings: () => inv('settings_get'),
    setSettings: patch => inv('settings_set', { patch }),
    hideToTray: () => { inv('window_hide'); },
    popup: () => { inv('window_popup'); },
    front: () => { inv('window_front'); },
    showReminder: r => { inv('reminder_show', { r }); },
    setTray: s => { inv('tray_state', { s }); },
    onShowPicker: cb => on('picker:show', o => cb(o || {})),
    onToggleTimer: cb => on('timer:toggle', () => cb()),
    onOpenSettings: cb => on('settings:open', () => cb()),
    setMini: st => { inv('mini_state', { st }); },
    onMiniState: cb => { on('mini:state', st => cb(st)); inv('mini_get').then(st => { if (st) cb(st); }).catch(() => {}); },
    miniAction: name => { inv('mini_action', { name }); },
    setPrefs: p => { inv('ui_prefs', { p }); },
    onWindowVisible: cb => on('window:visible', v => cb(!!v)),
    testWindows: () => Promise.resolve({ windows: [] }),
    onHiddenToTray: cb => on('window:hidden-to-tray', () => cb()),
  };
})();
