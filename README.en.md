# luci-app-run · Software Installer

`luci-app-run` (UI name: **Software Installer**) is a lightweight OpenWrt LuCI app that turns "upload a file → install/execute automatically" into a simple drag-and-drop, designed for router users who are not comfortable with the command line.

<img width="1920" height="500" alt="Software Installer banner" src="https://github.com/user-attachments/assets/ba7653ef-7414-45d3-973b-31e2c1ab6396" />

🖥️ **Interactive UI demo (simulated data): <https://wukongdaily.github.io/luci-app-run/>**

## Supported files

| File | Behavior |
|---|---|
| `.run` / `.sh` | Made executable and run directly; `.sh` asks for arguments before running |
| `.ipk` | Installed via opkg (OpenWrt 24.10 and earlier) |
| `.apk` | Installed via apk (OpenWrt 25.x); Android APK files are detected and blocked |
| `.zip` / `.tar.gz` | Package bundles: extracted, then every `.ipk` / `.apk` inside is installed one by one, with a summary |

## Feature overview

- **Drag and drop to install**: drag in or click to pick a file; execution starts automatically after upload. Large files go through a dedicated CGI binary upload endpoint (`/cgi-bin/luci-app-run-upload`, one-time token), close to native HTTP speed instead of base64-over-ubus chunking
- **Download from the web**: paste a `.run` / `.sh` / `.zip` / `.tar.gz` / `.ipk` / `.apk` URL — it downloads first (progress bar, cancellable), then executes; GitHub links offer one-click `gh-proxy.com` acceleration
- **Colorful live log**: real-time scrolling, ANSI color rendering, `\r` progress-bar overwriting, selectable / one-click copy / auto-follow
- **Clear pass/fail marker**: the log ends with `—— Done ✅ ——` or `—— Failed ❌ (exit code N) ——`
- **No false alarms on reinstall**: when apk finishes with warnings and a non-zero exit code, the installer re-checks the installed database (exact package + version match) and reports "already installed, all good" instead of scaring the user
- **Beginner-friendly errors**: every backend error is translated into plain Chinese/English (no file selected, over 256 MB, unsupported format, Android APK, not enough space in /tmp, expired task, …)
- **Version badge**: the currently installed version is shown next to the page title (read straight from the apk/opkg package database, still accurate after a reboot)
- **Guard rails**: `.exe` and similar formats are rejected, submissions are blocked while a task is running, strict liveness checks avoid false "task still running" reports

## Installation

Download the right package format from the Releases page and install it as below (once installed, every third-party package can just be dragged into **System → Software Installer**).

### OpenWrt 25.12.x (apk) — all through the web UI, no SSH

1. **Add the signing key once**: download `wukongdaily-luci-app-run.rsa2048.pub` from the Releases page, open **System → Administration → Repo Public Keys**, and **drag the key file into the input box** to submit (dragging a file saves it under a readable name like `wukongdaily-luci-app-run.pem`, while pasting text becomes `key_<timestamp>.pem`)
2. **Install from the web**: **System → Software → Upload Package**, pick `luci-app-run-*.apk` and install (all packages published here are properly signed, so signature verification passes)
3. Later upgrades: use **Check for updates → Upgrade now** inside the Software Installer page, or repeat step 2

### OpenWrt 21 ~ 24.10 (opkg)

Upload the `.ipk` on the **System → Software** page; or install it once via SSH, and from then on just drag files into **System → Software Installer**.

## Direct web install (apk signing trust)

OpenWrt 25.x rejects unsigned apk files by default, so uploading them on the official Software page fails. Every release of this project ships its signing public key; add it once and the official page installs our apks directly, **no SSH at all**:

1. Download `wukongdaily-luci-app-run.rsa2048.pub` from [Releases](../../releases) (or use the Pages mirror link)
2. In LuCI: **System → Administration → Repo Public Keys** (some firmwares: System → Administration → APK Keys), drag the key file into the input box and submit
3. Afterwards just upload our `.apk` under **System → Software → Upload Package** and install

> The Software Installer itself is unaffected — it always installs with `--allow-untrusted`, so any package can be dragged in and installed.

For maintainers: the signing key pair is generated once with `sh scripts/gen-signing-key.sh`; the private key lives in GitHub secrets (`APK_SIGN_KEY` / `APK_SIGN_CERT`) and CI signs automatically at build time; the public key is committed to the repo and shipped with every Release and the Pages site.

## Building with the OpenWrt SDK

Copy or symlink this directory into the package feed of an OpenWrt SDK, for example:

```sh
mkdir -p package/luci-app-run
cp -a /path/to/luci-app-run/* package/luci-app-run/
./scripts/feeds update -a
./scripts/feeds install -a
make package/luci-app-run/compile V=s
```

## Screenshot

<img width="3766" height="1660" alt="Software Installer UI (English)" src="screencap/screencap-en.jpg" />

## ❤️ Support the author ⬇️⬇️

<a href="https://wkdaily.cpolar.cn/01" target="_blank">
  <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"
       alt="Buy Me A Coffee"
       style="width:15%; height:auto;">
</a>
