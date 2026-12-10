# WebTrack — Digital Wellbeing Chrome Extension

WebTrack is a lightweight Chrome extension built with **Manifest V3** that tracks time spent on websites, visualizes browsing habits on an interactive dashboard, and sends alerts when daily website limits are reached.

All tracking data is stored locally using `chrome.storage.local`—no external servers or third-party analytics are used.

## Features

- **Automatic Time Tracking:** Tracks active tab usage in real time and saves elapsed time automatically via a background service worker and `chrome.alarms`.
- **Quick Popup Overview:** View today's total screen time, top 5 visited websites, and live progress bars for sites with daily limits.
- **Interactive Analytics Dashboard:**
  - **Daily & Multi-Day Views:** Filter usage by specific date, Today, Last 7 Days, or Last 30 Days.
  - **Weekly Summary:** Compare current week totals, daily averages, top website, and previous week totals.
  - **Charts:** Visualizes top websites and daily browsing trends using Chart.js.
- **Daily Time Limits & Alerts:** Set custom hour/minute limits per domain and receive a one-time daily Chrome notification when a limit is reached.
- **Privacy Controls:** Clear data for a single date or wipe all browsing history at any time.

## Tech Stack

- **JavaScript (ES6+)**, **HTML5**, **CSS3**
- **Chrome Extensions API (Manifest V3):** `tabs`, `storage`, `alarms`, `notifications`
- **Chart.js** (bundled locally)

## Project Structure

```text
WebTrack/
├── manifest.json           # Chrome Manifest V3 configuration
├── background/
│   └── tracker.js          # Service worker for tab tracking & limit alerts
├── popup/
│   ├── popup.html          # Extension popup UI
│   ├── popup.css
│   └── popup.js
├── dashboard/
│   ├── dashboard.html      # Full analytics & settings dashboard
│   ├── dashboard.css
│   └── dashboard.js
├── icons/
│   └── stopwatch.png       # Extension icon
└── lib/
    └── chart.umd.min.js    # Chart.js library
