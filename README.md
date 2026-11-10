# Video Downloader

A desktop application for downloading video and audio from websites supported by [yt-dlp](https://github.com/yt-dlp/yt-dlp). It allows users to select video quality, monitor download progress, and update yt-dlp directly from the application.

## Features

- **Video metadata** — retrieve the title, uploader, duration, and thumbnail from a video URL.
- **Quality selection** — choose from the available video resolutions.
- **Audio and video merging** — download video and audio streams and merge them using FFmpeg.
- **Download progress** — monitor progress, download speed, and estimated time remaining.
- **Download profiles** — use predefined yt-dlp argument profiles for different download scenarios.
- **yt-dlp updates** — update yt-dlp to the latest nightly version directly from the application.

## Tech Stack

- **Electron** — desktop application framework.
- **HTML, CSS, JavaScript** — user interface.
- **Node.js** — backend logic and process management.
- **yt-dlp** — video metadata extraction and downloading.
- **FFmpeg** — audio and video processing and merging.
- **JSON** — application and download profile configuration.

## Project Structure

```text
video-downloader/
├── bin/
│   ├── yt-dlp
│   └── ffmpeg
├── config/
│   └── downloadProfiles.json
├── renderer/
│   ├── assets/
│   ├── index.html
│   ├── renderer.js
│   └── styles.css
├── src/
│   ├── ipc/
│   │   └── videoHandlers.js
│   ├── services/
│   │   └── videoDownloader.js
│   └── utils/
│       └── paths.js
├── downloads/
├── main.js
├── preload.js
├── package.json
├── package-lock.json
└── README.md
```

## Requirements

- Node.js and npm.
- yt-dlp and FFmpeg binaries compatible with the target operating system and architecture.

The application currently supports local development and builds on macOS. Windows packaging is also configured.

## Installation and Launch

Clone the repository and navigate to the project directory:

```bash
git clone https://github.com/TrotskoStan/video-downloader.git
cd video-downloader
```

Install dependencies:

```bash
npm install
```

Make sure the required yt-dlp and FFmpeg binaries are available in the `bin/` directory.

Start the application:

```bash
npm start
```

## Usage

1. Launch the application.
2. Enter a video URL.
3. Retrieve the video information.
4. Select an available resolution.
5. Start the download.
6. Monitor the download progress.

Available formats and resolutions depend on the source website and yt-dlp support.

## Download Location

Downloaded files are saved in the `downloads/` directory.

The default filename format is:

```text
Video Title [ID] 1080p.mp4
```

The actual filename and extension may vary depending on the source and processing results.

The `downloads/` directory is excluded from Git to prevent downloaded media files from being committed.

## yt-dlp Updates

The application includes an **Update yt-dlp** action that updates the bundled executable to the latest nightly version.

The update command is:

```bash
./bin/yt-dlp --update-to nightly
```

Nightly builds include newer changes but may be less stable than official stable releases.

## Download Profiles

Download profiles are configured in `config/downloadProfiles.json`.

The application currently includes three profiles:

- **Default** — standard download settings.
- **Alternative** — additional options for handling extraction errors.
- **Compatibility** — uses IPv4 for network requests.

Additional yt-dlp arguments can be configured in this file.

## Build

The application uses [electron-builder](https://www.electron.build/) for packaging.

Install dependencies:

```bash
npm install
```

Build for the current platform:

```bash
npm run build
```

Build for macOS:

```bash
npm run build:mac
```

Build for Windows (x64):

```bash
npm run build:win
```

The Windows build produces a ZIP package containing the application.

Build artifacts are generated in the `dist/` directory.

**Note:** Windows builds require the Windows-specific `yt-dlp.exe` and `ffmpeg.exe` binaries in the `bin/` directory. These binaries are not included in the Git repository.


Build the application using electron-builder:

```bash
npm run build
```

Platform-specific scripts:

```bash
npm run build:mac
npm run build:win
```

Build artifacts are generated in the `dist/` directory.

## Notes

- Supported websites and available formats depend on yt-dlp.
- FFmpeg is required when separate audio and video streams need to be merged.
- Updating yt-dlp does not update Electron or FFmpeg.
- Use this application in accordance with applicable laws and the terms of service of the websites you access.
