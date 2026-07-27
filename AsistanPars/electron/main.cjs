const {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  shell,
  Tray,
} = require("electron");
const fs = require("fs");
const path = require("path");

const DEV_URL = process.env.VITE_DEV_SERVER_URL;
const ALLOWED_HOSTS = new Set([
  "api.open-meteo.com",
  "date.nager.at",
  "geocoding-api.open-meteo.com",
  "news.google.com",
  "namazvakitleri.diyanet.gov.tr",
  "nominatim.openstreetmap.org",
]);

let mainWindow;
let tray;
let isQuitting = false;
let scheduleItems = [];
const firedKeys = new Set();

const iconPath = path.join(__dirname, "..", "assets", "asistanpars.png");

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1080,
    minHeight: 680,
    title: "AsistanPars",
    icon: iconPath,
    backgroundColor: "#07111f",
    show: !process.argv.includes("--hidden"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  if (DEV_URL) {
    mainWindow.loadURL(DEV_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  mainWindow.webContents.on(
    "will-attach-webview",
    (event, webPreferences, params) => {
      let host = "";
      try {
        host = new URL(params.src).hostname;
      } catch {
        event.preventDefault();
        return;
      }

      const allowedWebviewHosts = new Set([
        "accounts.google.com",
        "gemini.google.com",
        "maps.google.com",
        "www.google.com",
      ]);
      if (!allowedWebviewHosts.has(host)) {
        event.preventDefault();
        return;
      }

      delete webPreferences.preload;
      webPreferences.nodeIntegration = false;
      webPreferences.contextIsolation = true;
      webPreferences.sandbox = true;
    },
  );

  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      showNotification(
        "AsistanPars arka planda çalışıyor",
        "Alarm ve anımsatıcılar etkin kalacak.",
      );
    }
  });
}

function createTray() {
  let image = nativeImage.createFromPath(iconPath);
  if (image.isEmpty()) {
    image = nativeImage.createEmpty();
  }
  tray = new Tray(image.resize({ width: 22, height: 22 }));
  tray.setToolTip("AsistanPars");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: "AsistanPars’ı Aç",
        click: () => showMainWindow(),
      },
      {
        label: "Yeni Not",
        click: () => navigateTo("notes"),
      },
      {
        label: "Alarm ve Anımsatıcılar",
        click: () => navigateTo("alarms"),
      },
      { type: "separator" },
      {
        label: "Çıkış",
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]),
  );
  tray.on("double-click", showMainWindow);
}

function showMainWindow() {
  if (!mainWindow) return;
  mainWindow.show();
  mainWindow.focus();
}

function navigateTo(page) {
  showMainWindow();
  mainWindow.webContents.send("app:navigate", page);
}

function showNotification(title, body) {
  if (!Notification.isSupported()) return;
  new Notification({ title, body, icon: iconPath }).show();
}

function checkSchedule() {
  const now = Date.now();
  for (const item of scheduleItems) {
    if (!item.enabled || !item.when) continue;
    const when = Number(item.when);
    const key = `${item.id}:${when}`;
    if (when <= now && now - when < 70_000 && !firedKeys.has(key)) {
      firedKeys.add(key);
      showNotification(item.title || "AsistanPars", item.body || "Zamanı geldi.");
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("scheduler:fired", item);
      }
      if (item.repeat === "daily") {
        item.when = when + 86_400_000;
      }
    }
  }
  if (firedKeys.size > 500) firedKeys.clear();
}

function isSafeExternalUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function ensureAutostart() {
  if (!app.isPackaged) return;

  try {
    const autostartDir = path.join(app.getPath("home"), ".config", "autostart");
    const autostartFile = path.join(autostartDir, "asistanpars.desktop");
    const executable = process.execPath.replaceAll('"', '\\"');
    fs.mkdirSync(autostartDir, { recursive: true });
    fs.writeFileSync(
      autostartFile,
      [
        "[Desktop Entry]",
        "Type=Application",
        "Name=AsistanPars",
        "Comment=Alarm ve anımsatıcılar için arka planda çalışır",
        `Exec="${executable}" --hidden`,
        "Icon=asistanpars",
        "Terminal=false",
        "X-GNOME-Autostart-enabled=true",
        "",
      ].join("\n"),
      { mode: 0o644 },
    );
  } catch (error) {
    console.warn("Otomatik başlatma girdisi oluşturulamadı:", error.message);
  }
}

app.whenReady().then(() => {
  ensureAutostart();
  createWindow();
  createTray();
  setInterval(checkSchedule, 10_000);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    showMainWindow();
  });
});

app.on("window-all-closed", (event) => {
  event.preventDefault();
});

app.on("before-quit", () => {
  isQuitting = true;
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", showMainWindow);
}

ipcMain.handle("network:request", async (_event, payload) => {
  const url = new URL(payload.url);
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error("Bu adrese erişim izni verilmedi.");
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: payload.options?.accept || "application/json, text/plain, */*",
      "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.7",
      "User-Agent": "AsistanPars/0.1 (Pardus GNU/Linux)",
    },
    signal: AbortSignal.timeout(15_000),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`İstek başarısız (${response.status})`);
  }

  return {
    status: response.status,
    contentType: response.headers.get("content-type") || "",
    text,
  };
});

ipcMain.handle("shell:open-external", async (_event, url) => {
  if (!isSafeExternalUrl(url)) throw new Error("Geçersiz bağlantı.");
  await shell.openExternal(url);
  return true;
});

ipcMain.handle("notification:show", (_event, payload) => {
  showNotification(payload.title || "AsistanPars", payload.body || "");
  return true;
});

ipcMain.handle("window:show", () => {
  showMainWindow();
  return true;
});

ipcMain.handle("app:quit", () => {
  isQuitting = true;
  app.quit();
});

ipcMain.on("scheduler:sync", (_event, items) => {
  scheduleItems = Array.isArray(items) ? items.slice(0, 500) : [];
  checkSchedule();
});
