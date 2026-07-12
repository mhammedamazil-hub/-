# Siraat ul Ilm

Premium Islamic Hifz & Team Management Platform built with:

- HTML5
- CSS3
- Modern Vanilla JavaScript (ES Modules)
- IndexedDB for persistence
- Service Worker + Web App Manifest for PWA support

## Highlights

- Fully browser-based and offline-ready
- Viewer Mode and Administrator Mode
- Teams, students, reciters, attendance, memorization, revision, leaderboard, notes, complaints, achievements, reports, settings, and profile sections
- Persistent local data via IndexedDB
- Import / export backups as JSON
- Installable PWA for GitHub Pages or any static hosting

## Run locally

Because service workers require HTTP/HTTPS, serve the folder with a static server instead of opening `index.html` directly.

Example:

```bash
cd siraat-ul-ilm
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Administrator setup

On first launch:

1. Open the app
2. Click **Admin Login**
3. Create the first local administrator account

That administrator account is stored locally in the browser for this workspace only.

## Deployment

This project is ready for static deployment, including GitHub Pages.
