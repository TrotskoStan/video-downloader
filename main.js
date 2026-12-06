
const { app, BrowserWindow, Menu, ipcMain } = require("electron");
const { registerVideoHandlers } = require("./src/ipc/videoHandlers");
const path = require("path");
const translations = {
    en: require("./renderer/locales/en.json"),
    ru: require("./renderer/locales/ru.json"),
};
let selectedLanguage = "en";

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 1000,
        height: 750,
        minWidth: 700,
        minHeight: 550,
        title: "Video Downloader",
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
        },
    });

    mainWindow.removeMenu();

    mainWindow.webContents.on("context-menu", (event, params) => {
        const labels = translations[selectedLanguage];
        const menu = Menu.buildFromTemplate([
            {
                label: labels.contextCut,
                click: () => mainWindow.webContents.cut(),
                enabled: params.editFlags.canCut,
            },
            {
                label: labels.contextCopy,
                click: () => mainWindow.webContents.copy(),
                enabled: params.editFlags.canCopy,
            },
            {
                label: labels.contextPaste,
                click: () => mainWindow.webContents.paste(),
                enabled: params.editFlags.canPaste,
            },
        ]);

        menu.popup();
    });

    mainWindow.loadFile(
        path.join(__dirname, "renderer", "index.html")
    );
}

app.whenReady().then(() => {
    registerVideoHandlers();
    createWindow();

    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

ipcMain.handle("app:get-locale", () => app.getLocale());
ipcMain.handle("app:get-translations", () => translations);
ipcMain.on("app:set-language", (_event, language) => {
    if (language === "en" || language === "ru") {
        selectedLanguage = language;
    }
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});
