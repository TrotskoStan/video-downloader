const { spawn } = require("child_process");
const { ytDlpPath } = require("../utils/paths");

function updateYtDlp() {
    return new Promise((resolve, reject) => {
        const child = spawn(ytDlpPath, ["--update-to", "nightly"], {
            windowsHide: true,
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
            reject(new Error(`Failed to start yt-dlp update: ${error.message}`));
        });

        child.on("close", (code) => {
            if (code !== 0) {
                reject(
                    new Error(stderr.trim() || `Update failed with code ${code}`)
                );
                return;
            }

            resolve({
                success: true,
                message: (stdout + stderr).trim() || "yt-dlp update completed.",
            });
        });
    });
}

module.exports = {
    updateYtDlp,
};