
const path = require("path");
const fs = require("fs");
const { app } = require("electron");

const isPackaged = app.isPackaged;

const projectRoot = path.resolve(__dirname, "../..");

const appDirectory = isPackaged
    ? path.dirname(app.getPath("exe"))
    : projectRoot;

const resourcesDirectory = isPackaged
    ? process.resourcesPath
    : projectRoot;

const executableExtension = process.platform === "win32" ? ".exe" : "";

const ytDlpPath = path.join(
    appDirectory,
    "bin",
    `yt-dlp${executableExtension}`
);

const ffmpegPath = path.join(
    appDirectory,
    "bin",
    `ffmpeg${executableExtension}`
);

const profilesPath = path.join(
    resourcesDirectory,
    "config",
    "downloadProfiles.json"
);

const downloadsPath = path.join(appDirectory, "downloads");

fs.mkdirSync(downloadsPath, { recursive: true });

module.exports = {
    projectRoot,
    ytDlpPath,
    ffmpegPath,
    profilesPath,
    downloadsPath,
};
