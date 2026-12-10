const totalTimeElement = document.getElementById("total-time");
const websiteListElement = document.getElementById("website-list");
const dashboardButton = document.getElementById("dashboard-btn");

function formatTime(seconds) {
    seconds = Math.max(0, Math.floor(seconds));

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${remainingSeconds}s`;
    return `${remainingSeconds}s`;
}

function getTodayKey() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

async function loadUsage() {
    try {
        const data = await chrome.storage.local.get(["usage", "limits"]);
        const todayUsage = data.usage?.[getTodayKey()] || {};
        const websiteLimits = data.limits || {};

        const totalSeconds = Object.values(todayUsage)
            .reduce((total, seconds) => total + seconds, 0);

        totalTimeElement.textContent = formatTime(totalSeconds);

        const websites = Object.entries(todayUsage)
            .sort((a, b) => b[1] - a[1]);

        websiteListElement.innerHTML = "";

        if (websites.length === 0) {
            websiteListElement.textContent =
                "No browsing activity yet. Start browsing to see your usage statistics.";
            return;
        }

        // Display the top 5 websites.
        websites.slice(0, 5).forEach(([domain, seconds]) => {
            const item = document.createElement("div");
            item.className = "website-item";

            const name = document.createElement("span");
            name.className = "website-name";
            name.textContent = domain;

            const time = document.createElement("span");
            time.className = "website-time";
            time.textContent = formatTime(seconds);

            item.append(name, time);

            // Show progress bar if this website has a daily limit.
            const limitMinutes = websiteLimits[domain];

            if (limitMinutes) {
                const limitSeconds = limitMinutes * 60;
                const remainingSeconds = limitSeconds - seconds;
                const percentage = Math.min((seconds / limitSeconds) * 100, 100);

                const limitInfo = document.createElement("div");
                limitInfo.className = "limit-info";

                const remainingText = document.createElement("p");
                remainingText.className = "remaining-time";
                remainingText.textContent = remainingSeconds > 0
                    ? `${formatTime(remainingSeconds)} remaining`
                    : "Daily limit reached";

                const progressTrack = document.createElement("div");
                progressTrack.className = "limit-progress-track";

                const progressBar = document.createElement("div");
                progressBar.className = "limit-progress-bar";
                progressBar.style.width = `${percentage}%`;

                if (percentage >= 100) {
                    progressBar.classList.add("limit-reached");
                }

                progressTrack.appendChild(progressBar);

                const usedText = document.createElement("p");
                usedText.className = "limit-used";
                usedText.textContent =
                    `${formatTime(seconds)} used / ${formatTime(limitSeconds)}`;

                limitInfo.append(remainingText, progressTrack, usedText);
                item.appendChild(limitInfo);
            }

            websiteListElement.appendChild(item);
        });
    } catch (error) {
        console.error("WebTrack popup error:", error);
        totalTimeElement.textContent = "Unavailable";
        websiteListElement.textContent = "Could not load usage data.";
    }
}

dashboardButton.addEventListener("click", () => {
    chrome.tabs.create({
        url: chrome.runtime.getURL("dashboard/dashboard.html")
    });
});

loadUsage();