
const { ipcMain } = require("electron");
const { updateYtDlp } = require("../services/ytDlpUpdater");

const {
    getVideoInfo,
    downloadVideo,
} = require("../services/videoDownloader");

function validateUrl(url) {
    if (typeof url !== "string" || !url.trim()) {
        throw new Error("A video URL is required.");
    }

    let parsedUrl;

    try {
        parsedUrl = new URL(url.trim());
    } catch {
        throw new Error("Invalid video URL.");
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Only HTTP and HTTPS URLs are supported.");
    }

    return url.trim();
}

function registerVideoHandlers() {
    ipcMain.handle("video:get-info", async (_event, { url, profileId }) => {
        const validUrl = validateUrl(url);
        return getVideoInfo(validUrl, profileId || "default");
    });

    ipcMain.handle("video:download", async (event, { url, height, profileId, mode }) => {
        const validUrl = validateUrl(url);

        return downloadVideo(
            validUrl,
            height,
            profileId || "default",
            (progress) => {
                if (!event.sender.isDestroyed()) {
                    event.sender.send("video:download-progress", progress);
                }
            },
            mode || "video"
        );
    });

    ipcMain.handle("yt-dlp:update", async () => {
        return updateYtDlp();
    });
}

module.exports = {
    registerVideoHandlers,
};
