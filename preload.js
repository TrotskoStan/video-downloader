
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
    getVideoInfo: (url, profileId) =>
        ipcRenderer.invoke("video:get-info", {
            url,
            profileId,
        }),

    downloadVideo: (url, height, profileId) =>
        ipcRenderer.invoke("video:download", {
            url,
            height,
            profileId,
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
