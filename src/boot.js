// Start-up: load the profile, translate, show the right first screen, wire up the desktop app.
(function boot() {
  const known = loadProfile();
  applyDraft(loadPrefs());
  remaining = DURATIONS.focus * MS_MIN; // the saved focus length, not the 25 min default
  applyProfile(); // language, accent, avatar, greeting, first render

  // Rehami always opens on the home screen: the app name, you, and the "let's focus" button.
  const afterWelcome = () => { goView('home', true); flushIntro(); };
  if (known) afterWelcome(); else showWelcome(afterWelcome);
  startLunchWatch();
  if (!(api && api.boot)) requestIntro(); // started by you: play the intro once the home screen is up

  if (api) {
    api.onShowPicker(o => {
      // Start-up pop-up during lunch: the lunch screen takes over instead.
      if (o && o.boot && lunchHoldsPopup()) { closePicker(); lunchTick(); return; }
      if (o && o.boot) { goView('home', true); requestIntro(); }  // start-up pop-up: home screen, then the intro
      else { playOpen(); openPicker(); }                           // "Start focus now": straight to the setup screen
    });
    api.onToggleTimer(() => $('toggle').click());
    api.onOpenSettings(openSettings);
    api.onWindowVisible(v => setSceneActive(v)); // the 8-bit scene rests while the window is hidden
    api.onHiddenToTray(() => {
      // The × only hides Rehami. Say so every time, with Rehami's own small card, and start from home next time.
      goView('home', true);
      api.showReminder({ kind: 'soft', icon: true, title: t('stillHere'), body: t('stillHereBody') });
    });
  }

  // Esc closes the top sheet, or leaves the setup screen (the lunch screens need an answer, so they ignore it).
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('intro').hidden) { $('intro').click(); return; } // skip the intro
    if (!$('lunch').hidden || !$('lunchover').hidden || !$('welcome').hidden) return;
    if (!$('settings').hidden) closeSettings();
    else if (!$('picker').hidden) dismissPicker();
  });
})();
