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
const languageSelect = document.querySelector("#language-select");

let dictionaries = null;
let currentLanguage = "en";
let systemLanguage = "en";

function t(key, values = {}) {
    let message = dictionaries[currentLanguage][key] || dictionaries.en[key] || key;
    for (const [name, value] of Object.entries(values)) {
        message = message.replaceAll(`{${name}}`, value);
    }
    return message;
}

function applyLanguage(language) {
    currentLanguage = language;
    document.documentElement.lang = language;
    window.api.setLanguage(language);

    document.querySelectorAll("[data-i18n]").forEach((element) => {
        element.textContent = t(element.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
        element.placeholder = t(element.dataset.i18nPlaceholder);
    });
    document.querySelectorAll("[data-i18n-title]").forEach((element) => {
        element.title = t(element.dataset.i18nTitle);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
        element.setAttribute("aria-label", t(element.dataset.i18nAria));
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
        element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
    });
    document.querySelectorAll("[data-i18n-alt]").forEach((element) => {
        element.alt = t(element.dataset.i18nAlt);
    });

    document.querySelectorAll("#profile option").forEach((option) => {
        option.textContent = t(`profile_${option.value}`);
    });
    document.title = t("appTitle");
    document.querySelector("footer").setAttribute("aria-label", t("footerLabel"));
    document.querySelector("#download-speed").textContent = t("speed", { value: "—" });
    document.querySelector("#time-left").textContent = t("remaining", { value: "—" });
    refreshDynamicLabels();
}

function refreshDynamicLabels() {
    const quality = document.querySelector("#quality");
    if (quality.dataset.empty && quality.options.length) {
        quality.options[0].textContent = t("chooseResolution");
    }
    const savedStatus = status.dataset.messageKey;
    if (savedStatus) {
        setStatus(savedStatus, status.dataset.messageType || "", status.dataset.messageValues ? JSON.parse(status.dataset.messageValues) : {});
    }
    const progressKey = progressStatus.dataset.messageKey;
    if (progressKey) progressStatus.firstChild.textContent = t(progressKey);
}

async function detectLanguage() {
    const saved = localStorage.getItem("video-downloader-language");
    let systemLocale = "en";
    try {
        systemLocale = await window.api.getSystemLocale();
    } catch (error) {
        console.warn("Could not read system locale:", error);
    }
    systemLanguage = /^ru(?:-|$)/i.test(systemLocale) ? "ru" : "en";
    languageSelect.value = saved === "ru" || saved === "en" ? saved : "auto";
    applyLanguage(languageSelect.value === "auto" ? systemLanguage : languageSelect.value);
}

function setStatus(key, type = "", values = {}) {
    status.dataset.messageKey = key;
    status.dataset.messageType = type;
    status.dataset.messageValues = JSON.stringify(values);
    status.textContent = t(key, values);
    status.className = `status ${type}`.trim();
    if (key === "extracting") {
        status.classList.add("loading");
        const loader = document.createElement("span");
        loader.className = "loader";
        status.appendChild(loader);
    }
}

function resetVideo() {
    videoSection.hidden = true;
    downloadButton.disabled = true;
    const quality = document.querySelector("#quality");
    quality.replaceChildren(new Option(t("chooseResolution"), ""));
    quality.dataset.empty = "true";
}

function formatDuration(seconds) {
    if (seconds == null || !Number.isFinite(seconds)) return t("durationUnavailable");
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function renderVideoInfo(video) {
    document.querySelector("#debug-output").value = JSON.stringify(video, null, 2);
    document.querySelector("#video-title").textContent = video.title;
    document.querySelector("#video-uploader").textContent = video.uploader || t("uploaderUnavailable");
    document.querySelector("#video-duration").textContent = formatDuration(video.duration);
    const thumbnail = document.querySelector("#thumbnail");
    thumbnail.alt = t("thumbnailAlt");
    if (video.thumbnail) {
        thumbnail.hidden = false;
        thumbnail.onerror = () => {
            console.error("Thumbnail failed to load:", thumbnail.src);
            thumbnail.onerror = null;
            thumbnail.src = "./assets/thumbnail-placeholder.webp";
            thumbnail.alt = t("thumbnailUnavailable");
        };
        thumbnail.src = video.thumbnail;
    } else {
        thumbnail.hidden = false;
        thumbnail.onerror = null;
        thumbnail.src = "./assets/thumbnail-placeholder.webp";
        thumbnail.alt = t("thumbnailUnavailable");
    }

    const qualitySelect = document.querySelector("#quality");
    qualitySelect.replaceChildren();
    qualitySelect.dataset.empty = "false";
    video.formats.forEach((format) => {
        const audioLabel = format.hasAudio ? "" : t("audioMerged");
        qualitySelect.add(new Option(`${format.resolution}${audioLabel}`, format.height));
    });
    if (qualitySelect.options.length > 0) {
        qualitySelect.selectedIndex = 0;
        downloadButton.disabled = false;
    } else {
        qualitySelect.add(new Option(t("noResolutions"), ""));
        downloadButton.disabled = true;
    }
    videoSection.hidden = false;
}

window.api.onDownloadProgress((progress) => {
    const { percent, speed, eta } = progress;
    progressSection.hidden = false;
    progressStatus.querySelector(".loader")?.remove();
    if (percent !== null && Number.isFinite(percent)) {
        const value = Math.round(percent);
        progressPercent.textContent = `${value}%`;
        progressBar.style.width = `${value}%`;
        progressTrack.setAttribute("aria-valuenow", String(value));
        progressStatus.dataset.messageKey = value >= 100 ? "finishing" : "downloading";
        progressStatus.textContent = t(progressStatus.dataset.messageKey);
    }
    document.querySelector("#download-speed").textContent = t("speed", { value: speed || "—" });
    document.querySelector("#time-left").textContent = t("remaining", { value: eta || "—" });
});

languageSelect.addEventListener("change", () => {
    const selectedLanguage = languageSelect.value;
    if (selectedLanguage === "auto") {
        localStorage.removeItem("video-downloader-language");
        applyLanguage(systemLanguage);
        return;
    }

    localStorage.setItem("video-downloader-language", selectedLanguage);
    applyLanguage(selectedLanguage);
});

urlInput.addEventListener("input", () => {
    resetVideo();
    clearUrlButton.hidden = !urlInput.value;
});

profileSelect.addEventListener("change", () => {
    const names = { default: "profile_default", alternative: "profile_alternative", compatibility: "profile_compatibility" };
    setStatus("profileSelected", "", { name: t(names[profileSelect.value]) });
});

document.querySelector("#quality").addEventListener("change", (event) => {
    downloadButton.disabled = !event.target.value;
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const url = urlInput.value.trim();
    if (!url) return setStatus("enterUrl", "error");
    try {
        const parsedUrl = new URL(url);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) return setStatus("httpOnly", "error");
    } catch {
        return setStatus("validUrl", "error");
    }
    fetchButton.disabled = true;
    resetVideo();
    setStatus("extracting");
    try {
        const video = await window.api.getVideoInfo(url, profileSelect.value);
        renderVideoInfo(video);
        setStatus("loaded", "success");
    } catch (error) {
        console.error("Video extraction failed:", error);
        setStatus("extractFailed", "error");
    } finally {
        fetchButton.disabled = false;
    }
});

downloadButton.addEventListener("click", async () => {
    const url = urlInput.value.trim();
    const height = Number(document.querySelector("#quality").value);
    downloadButton.disabled = true;
    fetchButton.disabled = true;
    progressSection.hidden = false;
    progressStatus.dataset.messageKey = "downloadStarting";
    progressStatus.textContent = t("downloadStarting");
    const loader = document.createElement("span");
    loader.className = "loader";
    progressStatus.appendChild(loader);
    progressPercent.textContent = "0%";
    progressBar.style.width = "0%";
    progressTrack.setAttribute("aria-valuenow", "0");
    document.querySelector("#download-speed").textContent = t("speed", { value: "—" });
    document.querySelector("#time-left").textContent = t("remaining", { value: "—" });
    setStatus("downloadStatus");
    try {
        await window.api.downloadVideo(url, height, profileSelect.value);
        progressStatus.dataset.messageKey = "downloadComplete";
        progressStatus.textContent = t("downloadComplete");
        progressPercent.textContent = "100%";
        progressBar.style.width = "100%";
        progressTrack.setAttribute("aria-valuenow", "100");
        setStatus("downloadSuccess", "success");
    } catch (error) {
        console.error("Video download failed:", error);
        progressStatus.dataset.messageKey = "downloadFailed";
        progressStatus.textContent = t("downloadFailed");
        setStatus("downloadError", "error");
    } finally {
        downloadButton.disabled = !document.querySelector("#quality").value;
        fetchButton.disabled = false;
    }
});

document.querySelector("#close-update-status").addEventListener("click", () => {
    document.querySelector("#update-status").hidden = true;
});

document.querySelector("#update-yt-dlp-button").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const buttonText = button.querySelector("[data-i18n]");
    const updateStatus = document.querySelector("#update-status");
    const updateMessage = document.querySelector("#update-status-message");
    button.disabled = true;
    buttonText.textContent = t("updateBusy");
    updateStatus.hidden = false;
    updateMessage.textContent = t("updateStarted");
    updateStatus.className = "update-status";
    try {
        const result = await window.api.updateYtDlp();
        updateMessage.textContent = result.message || t("updateCompleteFallback");
        updateStatus.classList.add("success");
    } catch (error) {
        console.error("yt-dlp update failed:", error);
        updateMessage.textContent = t("updateFailed", { message: error.message });
        updateStatus.classList.add("error");
    } finally {
        button.disabled = false;
        buttonText.textContent = t("updateButton");
    }
});

clearUrlButton.addEventListener("click", () => {
    urlInput.value = "";
    clearUrlButton.hidden = true;
    resetVideo();
    urlInput.focus();
});

document.querySelector("#quality").dataset.empty = "true";
window.api.getTranslations()
    .then((loadedDictionaries) => {
        dictionaries = loadedDictionaries;
        return detectLanguage();
    })
    .catch((error) => {
        console.error("Could not load translations:", error);
        dictionaries = { en: {}, ru: {} };
        detectLanguage();
    });
