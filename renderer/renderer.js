
const form = document.querySelector("#video-form");
const urlInput = document.querySelector("#video-url");
const profileSelect = document.querySelector("#profile");
const status = document.querySelector("#status");
const videoSection = document.querySelector("#video-section");
const fetchButton = document.querySelector("#fetch-button");
const downloadButton = document.querySelector("#download-button");
const progressSection = document.querySelector("#progress-section");
const progressStatus = document.querySelector("#progress-status");
const progressPercent = document.querySelector("#progress-percent");
const progressTrack = document.querySelector("#progress-track");
const progressBar = document.querySelector("#progress-bar");
const clearUrlButton = document.querySelector("#clear-url-button");

let unsubscribeDownloadProgress = null;


unsubscribeDownloadProgress = window.api.onDownloadProgress((progress) => {
    const { percent, speed, eta } = progress;

    progressSection.hidden = false;
    progressStatus.querySelector(".loader")?.remove();

    if (percent !== null && Number.isFinite(percent)) {
        const value = Math.round(percent);

        progressPercent.textContent = `${value}%`;
        progressBar.style.width = `${value}%`;
        progressTrack.setAttribute("aria-valuenow", String(value));

        progressStatus.textContent =
            value >= 100 ? "Finishing..." : "Downloading...";
    }

    document.querySelector("#download-speed").textContent =
        `Speed: ${speed || "—"}`;

    document.querySelector("#time-left").textContent =
        `Remaining: ${eta || "—"}`;
});


function setStatus(message, type = "") {
    status.textContent = message;
    status.className = `status ${type}`.trim();

    if (message === "Extracting video information...") {
        status.classList.add("loading");

        const loader = document.createElement("span");
        loader.className = "loader";

        status.appendChild(loader);
    }
}


function resetVideo() {
    videoSection.hidden = true;
    downloadButton.disabled = true;

    document.querySelector("#quality").replaceChildren(
        new Option("Choose resolution", "")
    );
}

function formatDuration(seconds) {
    if (seconds == null || !Number.isFinite(seconds)) {
        return "Duration unavailable";
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
    }

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function renderVideoInfo(video) {
    document.querySelector("#debug-output").value =
        JSON.stringify(video, null, 2);
    document.querySelector("#video-title").textContent = video.title;
    document.querySelector("#video-uploader").textContent =
        video.uploader || "Uploader unavailable";
    document.querySelector("#video-duration").textContent =
        formatDuration(video.duration);

    const thumbnail = document.querySelector("#thumbnail");

    if (video.thumbnail) {
        thumbnail.hidden = false;

        thumbnail.onerror = () => {
            console.error("Thumbnail failed to load:", thumbnail.src);

            thumbnail.onerror = null;
            thumbnail.src = "./assets/thumbnail-placeholder.webp";
            thumbnail.alt = "Thumbnail unavailable";
        };

        thumbnail.src = video.thumbnail;
    } else {
        thumbnail.hidden = false;
        thumbnail.onerror = null;
        thumbnail.src = "./assets/thumbnail-placeholder.webp";
        thumbnail.alt = "Thumbnail unavailable";
    }

    const qualitySelect = document.querySelector("#quality");

    qualitySelect.replaceChildren();

    video.formats.forEach((format) => {
        const audioLabel = format.hasAudio
            ? ""
            : " (audio merged separately)";

        qualitySelect.add(
            new Option(
                `${format.resolution}${audioLabel}`,
                format.height
            )
        );
    });

    // Select the highest available resolution by default.
    if (qualitySelect.options.length > 0) {
        qualitySelect.selectedIndex = 0;
        downloadButton.disabled = false;
    } else {
        qualitySelect.add(new Option("No resolutions available", ""));
        downloadButton.disabled = true;
    }

    videoSection.hidden = false;
    //downloadButton.disabled = true;
}

urlInput.addEventListener("input", () => {
    resetVideo();
});

profileSelect.addEventListener("change", () => {
    const profileName =
        profileSelect.options[profileSelect.selectedIndex].text;

    setStatus(`Selected profile: ${profileName}.`);
});

document.querySelector("#quality").addEventListener("change", (event) => {
    downloadButton.disabled = !event.target.value;
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const url = urlInput.value.trim();

    if (!url) {
        setStatus("Please enter a video URL.", "error");
        return;
    }

    try {
        const parsedUrl = new URL(url);

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            setStatus("Only HTTP and HTTPS URLs are supported.", "error");
            return;
        }
    } catch {
        setStatus("Please enter a valid URL.", "error");
        return;
    }

    const profileId = profileSelect.value;

    fetchButton.disabled = true;
    resetVideo();
    setStatus("Extracting video information...");

    try {
        const video = await window.api.getVideoInfo(url, profileId);

        renderVideoInfo(video);
        setStatus("Video information loaded successfully.", "success");
    } catch (error) {
        console.error("Video extraction failed:", error);

        setStatus(
            error.message || "Failed to extract video information.",
            "error"
        );
    } finally {
        fetchButton.disabled = false;
    }
});

downloadButton.addEventListener("click", async () => {
    const url = urlInput.value.trim();
    const height = Number(document.querySelector("#quality").value);
    const profileId = profileSelect.value;

    downloadButton.disabled = true;
    fetchButton.disabled = true;

    progressSection.hidden = false;
    progressStatus.textContent = "Starting download...";

    const loader = document.createElement("span");
    loader.className = "loader";
    progressStatus.appendChild(loader);

    progressPercent.textContent = "0%";
    progressBar.style.width = "0%";
    progressTrack.setAttribute("aria-valuenow", "0");

    document.querySelector("#download-speed").textContent = "Speed: —";
    document.querySelector("#time-left").textContent = "Remaining: —";

    setStatus("Downloading video...");

    try {
        await window.api.downloadVideo(url, height, profileId);

        progressStatus.textContent = "Download complete";
        progressPercent.textContent = "100%";
        progressBar.style.width = "100%";
        progressTrack.setAttribute("aria-valuenow", "100");

        setStatus("Video downloaded successfully.", "success");
    } catch (error) {
        console.error("Video download failed:", error);

        progressStatus.textContent = "Download failed";
        setStatus(
            error.message || "Failed to download video.",
            "error"
        );
    } finally {
        downloadButton.disabled = !document.querySelector("#quality").value;
        fetchButton.disabled = false;
    }
});



const updateYtDlpButton = document.querySelector("#update-yt-dlp-button");
const updateStatus = document.querySelector("#update-status");
const updateStatusMessage = document.querySelector("#update-status-message");

const closeUpdateStatus = document.querySelector("#close-update-status");

closeUpdateStatus.addEventListener("click", () => {
    updateStatus.hidden = true;
});

updateYtDlpButton.addEventListener("click", async () => {
    updateYtDlpButton.disabled = true;
    updateYtDlpButton.textContent = "Updating...";
    updateStatus.hidden = false;
    updateStatusMessage.textContent = "Updating yt-dlp to nightly...";
    updateStatus.className = "update-status";

    try {
        const result = await window.api.updateYtDlp();

        updateStatusMessage.textContent = result.message;
        updateStatus.classList.add("success");
    } catch (error) {
        updateStatusMessage.textContent = `Update failed: ${error.message}`;
        updateStatus.classList.add("error");
    } finally {
        updateYtDlpButton.disabled = false;
        updateYtDlpButton.textContent = "Update yt-dlp";
    }
});

urlInput.addEventListener("input", () => {
    clearUrlButton.hidden = !urlInput.value;
});

clearUrlButton.addEventListener("click", () => {
    urlInput.value = "";
    clearUrlButton.hidden = true;
    urlInput.focus();
});
