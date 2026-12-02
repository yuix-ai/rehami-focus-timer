#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    fs,
    path::PathBuf,
    sync::Mutex,
    thread,
    time::{Duration, Instant},
};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, State, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};

const CARD_MS: u64 = 15_000; // how long the corner reminder card stays
const SOFT_MS: u64 = 6_800; // gentle cards: show a moment, then fade away
const BRIDGE: &str = include_str!("../bridge.js");

// ---------- settings (settings.json in the user's app-data folder) ----------

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Settings {
    #[serde(default = "yes")]
    launch_at_login: bool,
    #[serde(default = "one")]
    boot_delay_min: u32,
    #[serde(default)]
    v: u32,
}
fn yes() -> bool {
    true
}
fn one() -> u32 {
    1
}
impl Default for Settings {
    fn default() -> Self {
        Settings { launch_at_login: true, boot_delay_min: 1, v: 2 }
    }
}

struct Shared {
    settings: Settings,
    mini_state: Value,
    theme: String,
    running: bool,
    quitting: bool,
    card_seq: u32,
}

struct AppState {
    shared: Mutex<Shared>,
    data_dir: PathBuf,
    fast: bool,
    boot: bool,
    now: String,
}

struct TrayItems {
    toggle: MenuItem<tauri::Wry>,
    login: CheckMenuItem<tauri::Wry>,
}

fn settings_file(s: &AppState) -> PathBuf {
    s.data_dir.join("settings.json")
}

fn load_settings(s: &AppState) -> Settings {
    let mut st: Settings = fs::read_to_string(settings_file(s))
        .ok()
        .and_then(|t| serde_json::from_str(&t).ok())
        .unwrap_or_default();
    if st.v < 2 {
        st.boot_delay_min = 1; // old files only held the old default
        st.v = 2;
    }
    st
}

fn save_settings(s: &AppState, st: &Settings) {
    let _ = fs::create_dir_all(&s.data_dir);
    if let Ok(t) = serde_json::to_string_pretty(st) {
        let _ = fs::write(settings_file(s), t);
    }
}

/// The user's own data folder: %APPDATA%\Rehami on Windows, ~/Library/Application Support/Rehami on Mac.
fn resolve_data_dir(app: &AppHandle) -> PathBuf {
    if let Ok(p) = std::env::var("FOCUS_USER_DATA") {
        return PathBuf::from(p); // test runs keep to their own folder
    }
    app.path()
        .data_dir()
        .unwrap_or_else(|_| std::env::temp_dir())
        .join("Rehami")
}

/// Register (or remove) start-with-the-computer for the current user only. No admin needed:
/// Windows uses HKCU\...\Run, Mac uses a LaunchAgent in ~/Library/LaunchAgents.
fn apply_login(app: &AppHandle, on: bool) {
    if cfg!(debug_assertions) && std::env::var("FOCUS_FORCE_LOGIN").ok().as_deref() != Some("1") {
        return; // a dev run would register the dev binary
    }
    let al = app.autolaunch();
    let _ = if on { al.enable() } else { al.disable() };
}

// ---------- windows ----------

fn init_script(st: &AppState) -> String {
    format!(
        "window.__REHAMI_CFG__={};\n{}",
        json!({ "fast": st.fast, "boot": st.boot, "now": st.now }),
        BRIDGE
    )
}

fn base_builder<'a>(app: &'a AppHandle, label: &str, url: &str) -> WebviewWindowBuilder<'a, tauri::Wry, AppHandle> {
    let st = app.state::<AppState>();
    let b = WebviewWindowBuilder::new(app, label, WebviewUrl::App(url.into()))
        .initialization_script(init_script(&st));
    #[cfg(windows)]
    let b = {
        let mut args = String::from(
            "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection \
             --autoplay-policy=no-user-gesture-required \
             --disable-background-timer-throttling --disable-renderer-backgrounding \
             --disable-backgrounding-occluded-windows",
        );
        // Test-only: lets the automated checks inspect the page (never set for normal use).
        if let Ok(port) = std::env::var("FOCUS_DEBUG_PORT") {
            args.push_str(&format!(" --remote-debugging-port={port}"));
        }
        b.data_directory(st.data_dir.join("webview")) // WebView2 keeps its storage in AppData, not beside the .exe
            .additional_browser_args(&args)
    };
    b
}

/// Bottom-right corner of the primary work area (the part not covered by the taskbar).
fn corner(app: &AppHandle, w: f64, h: f64, margin: f64, lift: f64) -> Option<PhysicalPosition<i32>> {
    let m = app.primary_monitor().ok()??;
    let sf = m.scale_factor();
    let wa = m.work_area();
    let x = wa.position.x as f64 + wa.size.width as f64 - (w + margin) * sf;
    let y = wa.position.y as f64 + wa.size.height as f64 - (h + margin + lift) * sf;
    Some(PhysicalPosition::new(x as i32, y as i32))
}

fn emit_main<S: Serialize + Clone>(app: &AppHandle, ev: &str, payload: S) {
    let _ = app.emit_to("main", ev, payload);
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        emit_main(app, "window:visible", true);
    }
}

fn hide_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.hide();
        emit_main(app, "window:visible", false);
    }
}

fn hide_mini(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("mini") {
        let _ = w.hide();
    }
}

fn show_window(app: &AppHandle) {
    hide_mini(app);
    if let Some(w) = app.get_webview_window("main") {
        if w.is_minimized().unwrap_or(false) {
            let _ = w.unminimize();
        }
        show_main(app);
        let _ = w.set_focus();
    }
}

/// Bring the window in front of everything for a moment (lunch alarm, start-up pop-up).
fn front(app: &AppHandle) {
    hide_mini(app);
    let Some(w) = app.get_webview_window("main") else { return };
    if w.is_minimized().unwrap_or(false) {
        let _ = w.unminimize();
    }
    let _ = w.set_always_on_top(true);
    show_main(app);
    let _ = w.set_focus();
    let a = app.clone();
    thread::spawn(move || {
        let t0 = Instant::now();
        loop {
            thread::sleep(Duration::from_millis(200));
            let focused = a
                .get_webview_window("main")
                .map(|w| w.is_focused().unwrap_or(false))
                .unwrap_or(false);
            if focused {
                thread::sleep(Duration::from_millis(800));
                break;
            }
            if t0.elapsed() > Duration::from_secs(30) {
                break;
            }
        }
        if let Some(w) = a.get_webview_window("main") {
            let _ = w.set_always_on_top(false);
        }
    });
}

/// The "time to focus?" pop-up: in front of other windows, session picker open.
fn popup(app: &AppHandle, boot: bool) {
    front(app);
    emit_main(app, "picker:show", json!({ "boot": boot }));
}

fn show_mini(app: &AppHandle) {
    let state = app.state::<AppState>().shared.lock().unwrap().mini_state.clone();
    if let Some(w) = app.get_webview_window("mini") {
        let _ = w.show();
        let _ = app.emit_to("mini", "mini:state", state);
        return;
    }
    let (w, h) = (244.0, 82.0);
    let mut b = base_builder(app, "mini", "mini.html")
        .title("Rehami")
        .inner_size(w, h)
        .decorations(false)
        .transparent(true)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .skip_taskbar(true)
        .shadow(false)
        .always_on_top(true)
        .visible(false);
    if let Some(p) = corner(app, w, h, 10.0, 0.0) {
        b = b.position(p.x as f64, p.y as f64); // physical px, corrected below
    }
    if let Ok(win) = b.build() {
        if let Some(p) = corner(app, w, h, 10.0, 0.0) {
            let _ = win.set_position(p);
        }
        let _ = win.show();
    }
}

fn show_card(app: &AppHandle, r: &Value) {
    let (theme, seq, mini_visible) = {
        let st = app.state::<AppState>();
        let mut sh = st.shared.lock().unwrap();
        sh.card_seq += 1;
        let mv = app.get_webview_window("mini").map(|w| w.is_visible().unwrap_or(false)).unwrap_or(false);
        (sh.theme.clone(), sh.card_seq, mv)
    };
    for (label, w) in app.webview_windows() {
        if label.starts_with("card-") {
            let _ = w.close();
        }
    }
    let clip = |k: &str, n: usize| -> String { r.get(k).and_then(Value::as_str).unwrap_or("").chars().take(n).collect() };
    let soft = r.get("kind").and_then(Value::as_str) == Some("soft");
    let icon = r.get("icon").map(|v| v.as_bool().unwrap_or(false) || v == "1").unwrap_or(false);
    let q = url::form_urlencoded::Serializer::new(String::new())
        .append_pair("emoji", &clip("emoji", 4))
        .append_pair("title", &clip("title", 80))
        .append_pair("body", &clip("body", 160))
        .append_pair("kind", if soft { "soft" } else { "" })
        .append_pair("icon", if icon { "1" } else { "" })
        .append_pair("theme", &theme)
        .finish();
    let (w, h) = (360.0, if soft { 100.0 } else { 128.0 });
    let label = format!("card-{seq}");
    let lift = if mini_visible { 88.0 } else { 0.0 };
    let b = base_builder(app, &label, &format!("reminder.html?{q}"))
        .title("Rehami reminder")
        .inner_size(w, h)
        .decorations(false)
        .transparent(true)
        .resizable(false)
        .skip_taskbar(true)
        .shadow(false)
        .always_on_top(true)
        .focused(false) // appears without taking the keyboard from what you are typing
        .focusable(false)
        .visible(false);
    if let Ok(win) = b.build() {
        if let Some(p) = corner(app, w, h, 12.0, lift) {
            let _ = win.set_position(p);
        }
        let _ = win.show();
        let a = app.clone();
        thread::spawn(move || {
            thread::sleep(Duration::from_millis(if soft { SOFT_MS } else { CARD_MS }));
            if let Some(w) = a.get_webview_window(&label) {
                let _ = w.close();
            }
        });
    }
}

// ---------- commands (what the page may ask the app to do) ----------

#[tauri::command]
fn settings_get(st: State<AppState>) -> Value {
    serde_json::to_value(st.shared.lock().unwrap().settings.clone()).unwrap_or(json!({}))
}

#[tauri::command]
fn settings_set(app: AppHandle, st: State<AppState>, tray: State<Mutex<Option<TrayItems>>>, patch: Value) -> Value {
    let snapshot = {
        let mut sh = st.shared.lock().unwrap();
        if let Some(b) = patch.get("launchAtLogin").and_then(Value::as_bool) {
            sh.settings.launch_at_login = b;
        }
        if let Some(n) = patch.get("bootDelayMin").and_then(Value::as_u64) {
            if [1, 3, 5, 10].contains(&n) {
                sh.settings.boot_delay_min = n as u32;
            }
        }
        sh.settings.clone()
    };
    save_settings(&st, &snapshot);
    apply_login(&app, snapshot.launch_at_login);
    if let Some(t) = tray.lock().unwrap().as_ref() {
        let _ = t.login.set_checked(snapshot.launch_at_login);
    }
    serde_json::to_value(snapshot).unwrap_or(json!({}))
}

#[tauri::command]
fn window_hide(app: AppHandle) {
    hide_main(&app);
}

#[tauri::command]
fn window_popup(app: AppHandle) {
    popup(&app, false);
}

#[tauri::command]
fn window_front(app: AppHandle) {
    front(&app);
}

#[tauri::command]
async fn reminder_show(app: AppHandle, r: Value) {
    show_card(&app, &r);
}

#[tauri::command]
fn ui_prefs(st: State<AppState>, p: Value) {
    if let Some(t) = p.get("theme").and_then(Value::as_str) {
        if t == "light" || t == "dark" {
            st.shared.lock().unwrap().theme = t.to_string();
        }
    }
}

#[tauri::command]
fn tray_state(app: AppHandle, st: State<AppState>, tray: State<Mutex<Option<TrayItems>>>, s: Value) {
    let tooltip: String = s.get("tooltip").and_then(Value::as_str).unwrap_or("Rehami").chars().take(120).collect();
    let running = s.get("running").and_then(Value::as_bool).unwrap_or(false);
    st.shared.lock().unwrap().running = running;
    if let Some(t) = tray.lock().unwrap().as_ref() {
        let _ = t.toggle.set_text(if running { "Pause timer" } else { "Start / resume timer" });
    }
    if let Some(ic) = app.tray_by_id("main") {
        let _ = ic.set_tooltip(Some(tooltip));
    }
}

#[tauri::command]
fn mini_get(st: State<AppState>) -> Value {
    st.shared.lock().unwrap().mini_state.clone()
}

#[tauri::command]
fn mini_state(app: AppHandle, state: State<AppState>, st: Value) {
    let Some(o) = st.as_object() else { return };
    let text = |v: Option<&Value>, n: usize| -> String { v.and_then(Value::as_str).unwrap_or("").chars().take(n).collect() };
    let accent = text(o.get("accent"), 9);
    let ok_accent = accent.starts_with('#') && accent.len() >= 4 && accent[1..].chars().all(|c| c.is_ascii_hexdigit());
    let labels = o.get("labels");
    let clean = json!({
        "time": text(o.get("time"), 12),
        "mode": text(o.get("mode"), 24),
        "running": o.get("running").and_then(Value::as_bool).unwrap_or(false),
        "accent": if ok_accent { accent } else { "#ffd84a".to_string() },
        "theme": if o.get("theme").and_then(Value::as_str) == Some("light") { "light" } else { "dark" },
        "labels": {
            "toggle": text(labels.and_then(|l| l.get("toggle")), 30),
            "open": text(labels.and_then(|l| l.get("open")), 30),
        },
    });
    state.shared.lock().unwrap().mini_state = clean.clone();
    if app.get_webview_window("mini").is_some() {
        let _ = app.emit_to("mini", "mini:state", clean);
    }
}

#[tauri::command]
fn mini_action(app: AppHandle, name: String) {
    if name == "restore" {
        show_window(&app);
    } else if name == "toggle" {
        emit_main(&app, "timer:toggle", ());
    }
}

// ---------- tray ----------

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let login_on = app.state::<AppState>().shared.lock().unwrap().settings.launch_at_login;
    let open = MenuItem::with_id(app, "open", "Open Rehami", true, None::<&str>)?;
    let start = MenuItem::with_id(app, "start", "Start focus now", true, None::<&str>)?;
    let settings = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
    let toggle = MenuItem::with_id(app, "toggle", "Start / resume timer", true, None::<&str>)?;
    let login_label = if cfg!(target_os = "macos") { "Launch at login" } else { "Launch with Windows" };
    let login = CheckMenuItem::with_id(app, "login", login_label, true, login_on, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit Rehami", true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&open, &start, &settings, &toggle, &sep1, &login, &sep2, &quit])?;

    let mut tb = TrayIconBuilder::with_id("main")
        .tooltip("Rehami")
        .menu(&menu)
        .show_menu_on_left_click(cfg!(target_os = "macos"))
        .on_menu_event(|app, ev| match ev.id().as_ref() {
            "open" => show_window(app),
            "start" => popup(app, false),
            "settings" => {
                show_window(app);
                emit_main(app, "settings:open", ());
            }
            "toggle" => emit_main(app, "timer:toggle", ()),
            "login" => {
                let on = {
                    let st = app.state::<AppState>();
                    let mut sh = st.shared.lock().unwrap();
                    sh.settings.launch_at_login = !sh.settings.launch_at_login;
                    save_settings(&st, &sh.settings);
                    sh.settings.launch_at_login
                };
                apply_login(app, on);
            }
            "quit" => {
                app.state::<AppState>().shared.lock().unwrap().quitting = true;
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, ev| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = ev {
                let app = tray.app_handle();
                let mini_up = app.get_webview_window("mini").map(|w| w.is_visible().unwrap_or(false)).unwrap_or(false);
                let main = app.get_webview_window("main");
                let focused = main.as_ref().map(|w| w.is_visible().unwrap_or(false) && w.is_focused().unwrap_or(false)).unwrap_or(false);
                if mini_up || !focused {
                    show_window(app);
                } else {
                    hide_main(app);
                }
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tb = tb.icon(icon.clone());
    }
    tb.build(app)?;
    *app.state::<Mutex<Option<TrayItems>>>().lock().unwrap() = Some(TrayItems { toggle, login });
    Ok(())
}

fn create_main(app: &AppHandle, boot: bool) -> tauri::Result<()> {
    let win = base_builder(app, "main", "index.html")
        .title("Rehami")
        .inner_size(460.0, 880.0)
        .min_inner_size(380.0, 600.0)
        .visible(!boot) // a start-up launch stays hidden until the pop-up
        .build()?;
    let a = app.clone();
    win.on_window_event(move |ev| match ev {
        // Closing the window hides it to the tray; Quit lives in the tray menu.
        WindowEvent::CloseRequested { api, .. } => {
            if a.state::<AppState>().shared.lock().unwrap().quitting {
                return;
            }
            api.prevent_close();
            hide_mini(&a);
            hide_main(&a);
            emit_main(&a, "window:hidden-to-tray", ());
        }
        // Minimize shrinks Rehami into a small card in the bottom-right corner instead of the taskbar.
        WindowEvent::Resized(_) => {
            if let Some(w) = a.get_webview_window("main") {
                if w.is_minimized().unwrap_or(false) {
                    let _ = w.unminimize();
                    hide_main(&a);
                    let a2 = a.clone();
                    thread::spawn(move || show_mini(&a2));
                }
            }
        }
        _ => {}
    });
    Ok(())
}

fn main() {
    let boot = std::env::args().any(|a| a == "--boot");
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_window(app)))
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec!["--boot"])))
        .manage(Mutex::new(None::<TrayItems>))
        .invoke_handler(tauri::generate_handler![
            settings_get,
            settings_set,
            window_hide,
            window_popup,
            window_front,
            reminder_show,
            ui_prefs,
            tray_state,
            mini_get,
            mini_state,
            mini_action
        ])
        .setup(move |app| {
            let handle = app.handle().clone();
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory); // menu-bar app, no Dock icon

            let data_dir = resolve_data_dir(&handle);
            let _ = fs::create_dir_all(&data_dir);
            let fast = std::env::var("FOCUS_FAST").ok().as_deref() == Some("1");
            let st = AppState {
                shared: Mutex::new(Shared {
                    settings: Settings::default(),
                    mini_state: json!({ "time": "--:--", "mode": "", "running": false }),
                    theme: "dark".into(),
                    running: false,
                    quitting: false,
                    card_seq: 0,
                }),
                data_dir,
                fast,
                boot,
                now: std::env::var("FOCUS_NOW").unwrap_or_default(),
            };
            let settings = load_settings(&st);
            save_settings(&st, &settings); // creates the file on first run
            let delay = settings.boot_delay_min;
            let login = settings.launch_at_login;
            st.shared.lock().unwrap().settings = settings;
            app.manage(st);

            apply_login(&handle, login); // re-registers with the current path, so a moved app keeps starting up
            create_main(&handle, boot)?;
            build_tray(&handle)?;
            if boot {
                let a = handle.clone();
                thread::spawn(move || {
                    thread::sleep(if fast { Duration::from_secs(4) } else { Duration::from_secs(delay as u64 * 60) });
                    popup(&a, true);
                });
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Rehami")
        .run(|_app, ev| {
            // Stay alive in the tray when every window is closed.
            if let tauri::RunEvent::ExitRequested { api, code, .. } = ev {
                if code.is_none() {
                    api.prevent_exit();
                }
            }
        });
}
