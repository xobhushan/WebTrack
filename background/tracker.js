const CHECKPOINT_ALARM = "webtrack-checkpoint";

// Extract clean domain from a URL (e.g., "https://www.youtube.com/..." -> "youtube.com").
function getDomain(url) {
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return null;
        }
        return parsed.hostname.replace(/^www\./, "");
    } catch {
        return null;
    }
}

// Return today's local date as YYYY-MM-DD.
function getTodayKey() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

// Send a one-time daily notification if a website reaches its limit.
async function checkTimeLimit(domain, dateKey, totalSeconds) {
    const { limits = {}, limitAlerts = {} } = await chrome.storage.local.get([
        "limits",
        "limitAlerts"
    ]);

    const limitMinutes = limits[domain];
    if (!limitMinutes || totalSeconds < limitMinutes * 60) {
        return;
    }

    // Already alerted today.
    if (limitAlerts[dateKey]?.[domain]) {
        return;
    }

    await chrome.notifications.create({
        type: "basic",
        iconUrl: chrome.runtime.getURL("icons/stopwatch.png"),
        title: "WebTrack — Time limit reached",
        message: `You've reached your daily limit for ${domain}.`
    });

    if (!limitAlerts[dateKey]) {
        limitAlerts[dateKey] = {};
    }
    limitAlerts[dateKey][domain] = true;

    await chrome.storage.local.set({ limitAlerts });
}

// Save elapsed time for the current active session.
async function saveCurrentSession() {
    const { session, usage = {} } = await chrome.storage.local.get([
        "session",
        "usage"
    ]);

    if (!session) return;

    const now = Date.now();
    const seconds = Math.floor((now - session.startedAt) / 1000);

    if (seconds > 0) {
        const today = getTodayKey();
        if (!usage[today]) {
            usage[today] = {};
        }

        usage[today][session.domain] =
            (usage[today][session.domain] || 0) + seconds;

        await chrome.storage.local.set({
            usage,
            session: { ...session, startedAt: now }
        });

        await checkTimeLimit(session.domain, today, usage[today][session.domain]);
    }
}

// Switch tracking to the currently active tab.
async function updateActiveTab() {
    await saveCurrentSession();

    const [activeTab] = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true
    });

    const domain = activeTab ? getDomain(activeTab.url || "") : null;

    if (!domain) {
        await chrome.storage.local.set({ session: null });
        return;
    }

    await chrome.storage.local.set({
        session: {
            domain,
            tabId: activeTab.id,
            startedAt: Date.now()
        }
    });
}

// Handle clear-history requests from the dashboard.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action !== "CLEAR_USAGE") return;

    (async () => {
        const { usage = {}, limitAlerts = {}, session } =
            await chrome.storage.local.get(["usage", "limitAlerts", "session"]);

        if (message.all) {
            await chrome.storage.local.set({
                usage: {},
                limitAlerts: {},
                session: session ? { ...session, startedAt: Date.now() } : null
            });
        } else if (message.date) {
            delete usage[message.date];
            delete limitAlerts[message.date];

            const updatedSession =
                session && message.date === getTodayKey()
                    ? { ...session, startedAt: Date.now() }
                    : session;

            await chrome.storage.local.set({
                usage,
                limitAlerts,
                session: updatedSession
            });
        }

        sendResponse({ success: true });
    })().catch(error => {
        console.error("WebTrack clear error:", error);
        sendResponse({ success: false });
    });

    return true;
});

// Event listeners.
chrome.tabs.onActivated.addListener(updateActiveTab);

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url && tab.active) {
        updateActiveTab();
    }
});

chrome.tabs.onRemoved.addListener(updateActiveTab);

chrome.windows.onFocusChanged.addListener(async windowId => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
        await saveCurrentSession();
        await chrome.storage.local.set({ session: null });
    } else {
        await updateActiveTab();
    }
});

chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === CHECKPOINT_ALARM) {
        saveCurrentSession();
    }
});

chrome.runtime.onInstalled.addListener(() => {
    chrome.alarms.create(CHECKPOINT_ALARM, { periodInMinutes: 1 });
    chrome.storage.local.set({ session: null });
    updateActiveTab();
});

chrome.runtime.onStartup.addListener(() => {
    chrome.alarms.create(CHECKPOINT_ALARM, { periodInMinutes: 1 });
    chrome.storage.local.set({ session: null });
    updateActiveTab();
});