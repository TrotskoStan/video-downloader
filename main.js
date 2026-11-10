
const { app, BrowserWindow, Menu } = require("electron");
const { registerVideoHandlers } = require("./src/ipc/videoHandlers");
const path = require("path");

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
        const menu = Menu.buildFromTemplate([
            { role: "cut", enabled: params.editFlags.canCut },
            { role: "copy", enabled: params.editFlags.canCopy },
            { role: "paste", enabled: params.editFlags.canPaste },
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

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});
