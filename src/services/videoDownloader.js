
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const {
    ytDlpPath,
    ffmpegPath,
    profilesPath,
    downloadsPath,
} = require("../utils/paths");

function loadConfig() {
    const content = fs.readFileSync(profilesPath, "utf8");
    return JSON.parse(content);
}

function getProfile(config, profileId) {
    const profile = config.profiles?.[profileId];

    if (!profile) {
        throw new Error(`Unknown extraction profile: ${profileId}`);
    }

    return profile;
}

function replacePlaceholders(value, values) {
    return value.replace(/\{([a-zA-Z]+)\}/g, (match, key) => {
        if (Object.prototype.hasOwnProperty.call(values, key)) {
            return String(values[key]);
        }

        return match;
    });
}

function resolveArgs(args, values) {
    return args.map((arg) => replacePlaceholders(arg, values));
}

function runYtDlp(args) {
    return new Promise((resolve, reject) => {
        const child = spawn(ytDlpPath, args, {
            stdio: ["ignore", "pipe", "pipe"],
        });

        let stdout = "";
        let stderr = "";

        child.stdout.setEncoding("utf8");
        child.stderr.setEncoding("utf8");

        child.stdout.on("data", (chunk) => {
            stdout += chunk;
        });

        child.stderr.on("data", (chunk) => {
            stderr += chunk;
        });

        child.on("error", (error) => {
            reject(new Error(`Failed to start yt-dlp: ${error.message}`));
        });

        child.on("close", (code) => {
            if (code !== 0) {
                reject(
                    new Error(stderr.trim() || `yt-dlp exited with code ${code}`)
                );
                return;
            }

            resolve(stdout);
        });
    });
}

function runYtDlpWithProgress(args, onProgress) {
    return new Promise((resolve, reject) => {
        const child = spawn(ytDlpPath, args, {
            stdio: ["ignore", "pipe", "pipe"],
        });

        let stderr = "";
        let pending = "";
        let settled = false;

        child.stdout.setEncoding("utf8");
        child.stderr.setEncoding("utf8");

        function parseProgress(line) {
            try {
                const progress = JSON.parse(line);

                if (progress.status === "started" || progress.status === "finished") {
                    onProgress({
                        stage: "postprocess",
                        status: progress.status,
                        postprocessor: progress.postprocessor || null,
                    });
                    return;
                }

                const percent = parseFloat(
                    progress._percent_str ?? progress._percent
                );

                onProgress({
                    stage: "download",
                    percent: Number.isFinite(percent) ? percent : null,
                    speed: progress._speed_str || null,
                    eta: progress._eta_str || null,
                });
            } catch {
                // Ignore non-JSON output.
            }
        }

        child.stdout.on("data", (chunk) => {
            pending += chunk;

            const lines = pending.split(/\r?\n/);
            pending = lines.pop() || "";

            for (const line of lines) {
                parseProgress(line.trim());
            }
        });

        child.stderr.on("data", (chunk) => {
            stderr += chunk;
        });

        child.on("error", (error) => {
            if (settled) return;
            settled = true;

            reject(new Error(`Failed to start yt-dlp: ${error.message}`));
        });

        child.on("close", (code) => {
            if (settled) return;
            settled = true;

            if (pending.trim()) {
                parseProgress(pending.trim());
            }

            if (code !== 0) {
                reject(
                    new Error(stderr.trim() || `yt-dlp exited with code ${code}`)
                );
                return;
            }

            resolve({ success: true });
        });
    });
}

async function getVideoInfo(url, profileId = "default") {
    const config = loadConfig();
    const profile = getProfile(config, profileId);
    const metadataSettings = config.settings.metadata;

    const values = {
        ffmpegPath,
    };

    const args = [
        ...resolveArgs(metadataSettings.args, values),
        ...resolveArgs(profile.args || [], values),
        url,
    ];

    const output = await runYtDlp(args);
    const data = JSON.parse(output);

    const thumbnails = data.thumbnails || [];

    const thumbnail =
        data.thumbnail ||
        thumbnails.find((item) => item.id === "maxres")?.url ||
        thumbnails.find((item) => item.url)?.url ||
        "";

    const formats = (data.formats || [])
        .filter(
            (format) =>
                format.height &&
                format.vcodec !== "none"
        )
        .map((format) => ({
            formatId: format.format_id,
            height: format.height,
            resolution: `${format.height}p`,
            hasAudio: format.acodec !== "none",
            url: format.url,
            protocol: format.protocol,
            ext: format.ext,
            vcodec: format.vcodec,
            acodec: format.acodec,
            httpHeaders: format.http_headers,
        }));

    const uniqueFormats = [
        ...new Map(
            formats.map((format) => [
                `${format.height}`,
                format,
            ])
        ).values(),
    ].sort((a, b) => b.height - a.height);

    return {
        title: data.title || "Untitled video",
        thumbnail,
        duration: data.duration || null,
        uploader: data.uploader || data.channel || "",
        formats: uniqueFormats,
    };
}

function downloadVideo(
    url,
    height,
    profileId = "default",
    onProgress = () => { },
    mode = "video"
) {
    if (!["video", "mp3"].includes(mode)) {
        return Promise.reject(new Error("Invalid download mode."));
    }

    const resolution = Number(height);

    if (mode === "video" && (!Number.isInteger(resolution) || resolution <= 0)) {
        return Promise.reject(new Error("Invalid video resolution."));
    }

    let config;
    let profile;
    let downloadSettings;

    try {
        config = loadConfig();
        profile = getProfile(config, profileId);
        downloadSettings = config.settings.download;
    } catch (error) {
        return Promise.reject(error);
    }

    try {
        fs.mkdirSync(downloadsPath, { recursive: true });
    } catch (error) {
        return Promise.reject(
            new Error(`Failed to create downloads directory: ${error.message}`)
        );
    }

    const isMp3 = mode === "mp3";
    const format = isMp3
        ? downloadSettings.audioFormat
        : replacePlaceholders(downloadSettings.format, { resolution });
    const outputFilename = replacePlaceholders(
        isMp3 ? downloadSettings.audioOutputTemplate : downloadSettings.outputTemplate,
        { resolution }
    );

    const outputTemplate = path.join(downloadsPath, outputFilename);

    const values = {
        ffmpegPath,
        format,
        resolution,
        outputTemplate,
    };

    const args = [
        ...resolveArgs(downloadSettings.args, values),
        ...resolveArgs(profile.args || [], values),
        "-f",
        format,
        ...(isMp3
            ? ["--extract-audio", "--audio-format", "mp3"]
            : ["--merge-output-format", downloadSettings.mergeOutputFormat]),
        "-o",
        outputTemplate,
        url,
    ];

    return runYtDlpWithProgress(args, onProgress);
}

module.exports = {
    getVideoInfo,
    downloadVideo,
};
