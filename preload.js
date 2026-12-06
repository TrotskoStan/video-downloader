
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
    getSystemLocale: () => ipcRenderer.invoke("app:get-locale"),
    getTranslations: () => ipcRenderer.invoke("app:get-translations"),
    setLanguage: (language) => ipcRenderer.send("app:set-language", language),
    getVideoInfo: (url, profileId) =>
        ipcRenderer.invoke("video:get-info", {
            url,
            profileId,
        }),

    downloadVideo: (url, height, profileId, mode) =>
        ipcRenderer.invoke("video:download", {
            url,
            height,
            profileId,
            mode,
        }),

    updateYtDlp: () =>
        ipcRenderer.invoke("yt-dlp:update"),

    onDownloadProgress: (callback) => {
        const listener = (_event, progress) => callback(progress);

        ipcRenderer.on("video:download-progress", listener);

        return () => {
            ipcRenderer.removeListener("video:download-progress", listener);
        };
    },
});
