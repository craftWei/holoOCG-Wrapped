# Bushi Wrapped 2026: Installation and Quick Start

This guide covers loading the **Bushi Stats Exporter** as a temporary Firefox add-on and opening **Bushi Wrapped** with your 2026 match history.

## What you need

- Desktop **Firefox**.
- The **Bushi Stats Exporter** extension package, extracted into a folder containing `manifest.json`.
- The **Bushi Wrapped** app files (`wrapped.html`, `wrapped.js`, `wrapped.css`, and its `assets` folder).
- Access to your Bushi Navi account and its 2026 tournament/match history.

> **Important:** The exporter and the Wrapped viewer are separate parts. Do not try to install the Wrapped-only ZIP as a Firefox extension unless it contains `manifest.json`. Keep the Wrapped HTML, JavaScript, CSS and assets together.

## 1. Install the temporary Firefox add-on

1. Download the exporter ZIP and **extract** it into a folder. Do not select the ZIP itself when following the steps below.
2. Open **Firefox** and enter `about:debugging` in the address bar.
3. Select **This Firefox** from the sidebar.
4. Click **Load Temporary Add-on…**.
5. Browse to the extracted exporter folder and select **`manifest.json`**.
6. Confirm that the exporter appears under **Temporary Extensions**.

Temporary add-ons are removed when Firefox restarts. To use it again, repeat the loading steps. If you edit extension files, use **Reload** on the same debugging page.

## 2. Export your 2026 history

1. In the same Firefox session, sign in to [Bushi Navi](https://www.en.bushi-navi.com/).
2. Open your player profile and tournament/match history.
3. Use the **Bushi Stats Exporter** controls to retrieve your history for **2026**. If the exporter offers a year filter, select **2026** before exporting.
4. Download the history as **JSON**, if available. A typical output name is `bushi-2026-history.json`.
5. Save the file somewhere easy to find, such as **Downloads**.

**Check:** Your export should contain your 2026 events and match results. If it is empty, verify that you are signed in, on the correct profile, and using the correct year. Do not rename a CSV to `.json`; use an actual JSON export for the Wrapped viewer.

## 3. Open Bushi Wrapped

1. Extract the **Bushi Wrapped** app into its own folder.
2. Keep these items together:
   - `wrapped.html`
   - `wrapped.js`
   - `wrapped.css`
   - `assets/` (including the card and demo marker images)
3. Open **`wrapped.html`** in Firefox (for example, drag the file into a Firefox tab).
4. Use the app's **file import / choose file** control to select your exported **2026 JSON**.
5. Start or generate your Wrapped recap using the app's on-screen control.
6. Navigate through the slides to view your match statistics, busiest month, opponents, prizes and demo-event recap.

If your build has a **year selector**, choose **2026**. If it has a **theme toggle**, select Dark or Light mode as preferred.

## 4. Save your summary image

1. In the Wrapped app, click **Save Summary PNG**.
2. Choose **All events** or **Cups only**.
3. Under **Card I'm bragging about**, choose the prize card to feature.
4. Click **Generate PNG** and save the image.

## Troubleshooting

| Problem | What to try |
| --- | --- |
| Firefox cannot load the extension | Extract the exporter package and select its `manifest.json`, not the Wrapped viewer files. |
| Extension disappeared | Firefox temporary add-ons do not survive a browser restart. Load it again using `about:debugging`. |
| No history appears | Sign in to the right Bushi Navi profile, select 2026, and export again. |
| Wrapped page is blank | Check that `wrapped.html`, `wrapped.js`, `wrapped.css` and `assets/` are together. |
| Images are missing | Preserve the filenames and `assets/` folder structure when extracting or updating. |
| Imported data is rejected | Use the exporter-generated history JSON rather than a CSV or manually renamed file. |
| Updated version looks unchanged | Reload the Wrapped tab (try a hard refresh) and verify you replaced the correct files. |

## Notes

- The prize counts and some eligibility-based results are **estimates**, not proof of physical ownership.
- Demo-session slides depend on recognizable event names and dates in the exported history.
- Temporary installation is intended for local testing. Only load an add-on you trust.

## Reference

- [Mozilla: Temporary installation in Firefox](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/)
- [Mozilla: about:debugging](https://source.firefox.dev/docs/devtools-user/about_colon_debugging/)
