const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("asistan", {
  platform: process.platform,
  request: (url, options = {}) =>
    ipcRenderer.invoke("network:request", { url, options }),
  openExternal: (url) => ipcRenderer.invoke("shell:open-external", url),
  syncSchedule: (items) => ipcRenderer.send("scheduler:sync", items),
  showNotification: (payload) =>
    ipcRenderer.invoke("notification:show", payload),
  showWindow: () => ipcRenderer.invoke("window:show"),
  quit: () => ipcRenderer.invoke("app:quit"),
  onNavigate: (callback) => {
    const handler = (_event, page) => callback(page);
    ipcRenderer.on("app:navigate", handler);
    return () => ipcRenderer.removeListener("app:navigate", handler);
  },
  onScheduleFired: (callback) => {
    const handler = (_event, item) => callback(item);
    ipcRenderer.on("scheduler:fired", handler);
    return () => ipcRenderer.removeListener("scheduler:fired", handler);
  },
});

