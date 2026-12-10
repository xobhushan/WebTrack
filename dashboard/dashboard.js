const totalTimeElement = document.getElementById("total-time");
const websiteCountElement = document.getElementById("website-count");
const topWebsiteElement = document.getElementById("top-website");
const topWebsiteTimeElement = document.getElementById("top-website-time");
const websiteTableElement = document.getElementById("website-table");
const datePicker = document.getElementById("date-picker");
const weeklyTotalElement = document.getElementById("weekly-total");
const dailyAverageElement = document.getElementById("daily-average");
const weeklyTopWebsiteElement = document.getElementById("weekly-top-website");
const previousWeekTotalElement = document.getElementById("previous-week-total");
const limitDomainInput = document.getElementById("limit-domain");
const limitHoursInput = document.getElementById("limit-hours");
const limitMinutesInput = document.getElementById("limit-minutes");
const addLimitButton = document.getElementById("add-limit-btn");
const limitListElement = document.getElementById("limit-list");

let websiteLimits = {};
let usageChart = null;
let dailyUsageChart = null;
let usageData = {};
let selectedPeriod = "today";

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

function getDateKeyDaysAgo(daysAgo) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function renderWeeklySummary() {
    let weeklyTotal = 0;
    let previousWeekTotal = 0;
    const websiteTotals = {};

    for (let i = 0; i < 7; i++) {
        const dailyUsage = usageData[getDateKeyDaysAgo(i)] || {};
        for (const [domain, seconds] of Object.entries(dailyUsage)) {
            weeklyTotal += seconds;
            websiteTotals[domain] = (websiteTotals[domain] || 0) + seconds;
        }
    }

    for (let i = 7; i < 14; i++) {
        const dailyUsage = usageData[getDateKeyDaysAgo(i)] || {};
        previousWeekTotal += Object.values(dailyUsage)
            .reduce((total, seconds) => total + seconds, 0);
    }

    const dailyAverage = Math.round(weeklyTotal / 7);
    const topWebsite = Object.entries(websiteTotals)
        .sort((a, b) => b[1] - a[1])[0];

    weeklyTotalElement.textContent = formatTime(weeklyTotal);
    dailyAverageElement.textContent = formatTime(dailyAverage);
    weeklyTopWebsiteElement.textContent = topWebsite ? topWebsite[0] : "--";
    previousWeekTotalElement.textContent = formatTime(previousWeekTotal);
}

function renderChart(websites) {
    const chartElement = document.getElementById("usage-chart");
    const topWebsites = websites.slice(0, 8);

    if (usageChart) {
        usageChart.destroy();
        usageChart = null;
    }

    if (topWebsites.length === 0) {
        chartElement.textContent = "No browsing activity for this period.";
        return;
    }

    chartElement.innerHTML = '<canvas id="websiteChart"></canvas>';
    const canvas = document.getElementById("websiteChart");

    usageChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: topWebsites.map(([domain]) => domain),
            datasets: [{
                label: "Time spent (minutes)",
                data: topWebsites.map(([, seconds]) =>
                    Number((seconds / 60).toFixed(2))
                ),
                backgroundColor: "#8293ff",
                borderRadius: 6,
                barThickness: 22
            }]
        },
        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: "Website Usage",
                    color: "#ffffff",
                    font: { size: 16 }
                },
                tooltip: {
                    callbacks: {
                        label: context => {
                            const minutes = context.raw;
                            const hours = Math.floor(minutes / 60);
                            const remaining = Math.round(minutes % 60);
                            return hours > 0
                                ? `${hours} hr ${remaining} min`
                                : `${remaining} min`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    title: { display: true, text: "Minutes", color: "#a1a1aa" },
                    ticks: { color: "#a1a1aa" },
                    grid: { color: "#303447" }
                },
                y: {
                    ticks: { color: "#d4d4d8" },
                    grid: { display: false }
                }
            }
        }
    });
}

function renderDailyChart(days, endDate = new Date()) {
    const canvas = document.getElementById("dailyUsageChart");
    const labels = [];
    const dailyTotals = [];

    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(endDate);
        date.setDate(date.getDate() - i);

        const dateKey =
            `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

        const dailyUsage = usageData[dateKey] || {};
        const totalSeconds = Object.values(dailyUsage)
            .reduce((total, seconds) => total + seconds, 0);

        labels.push(dateKey.slice(5));
        dailyTotals.push(Number((totalSeconds / 60).toFixed(2)));
    }

    if (dailyUsageChart) {
        dailyUsageChart.destroy();
    }

    dailyUsageChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels,
            datasets: [{
                label: "Daily usage (minutes)",
                data: dailyTotals,
                backgroundColor: "#8293ff",
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: context => {
                            const minutes = context.raw;
                            const hours = Math.floor(minutes / 60);
                            const remaining = Math.round(minutes % 60);
                            return hours > 0
                                ? `${hours} hr ${remaining} min`
                                : `${remaining} min`;
                        }
                    }
                }
            },
            scales: {
                x: { ticks: { color: "#d4d4d8" }, grid: { display: false } },
                y: {
                    beginAtZero: true,
                    title: { display: true, text: "Minutes", color: "#a1a1aa" },
                    ticks: { color: "#a1a1aa" },
                    grid: { color: "#303447" }
                }
            }
        }
    });
}

function renderStatsAndTable(websites, emptyMessage) {
    const totalSeconds = websites.reduce((total, [, seconds]) => total + seconds, 0);

    totalTimeElement.textContent = formatTime(totalSeconds);
    websiteCountElement.textContent = websites.length;

    if (websites.length > 0) {
        const [domain, seconds] = websites[0];
        topWebsiteElement.textContent = domain;
        topWebsiteTimeElement.textContent = formatTime(seconds);
    } else {
        topWebsiteElement.textContent = "--";
        topWebsiteTimeElement.textContent = "No activity";
    }

    websiteTableElement.innerHTML = "";

    if (websites.length === 0) {
        websiteTableElement.textContent = emptyMessage;
        return;
    }

    websites.forEach(([domain, seconds]) => {
        const row = document.createElement("div");
        row.className = "website-row";

        const domainElement = document.createElement("span");
        domainElement.className = "domain";
        domainElement.textContent = domain;

        const timeElement = document.createElement("span");
        timeElement.className = "time";
        timeElement.textContent = formatTime(seconds);

        row.append(domainElement, timeElement);
        websiteTableElement.appendChild(row);
    });
}

function renderDashboard(date) {
    renderDailyChart(1, new Date(`${date}T00:00:00`));
    const websites = Object.entries(usageData[date] || {})
        .sort((a, b) => b[1] - a[1]);

    renderChart(websites);
    renderStatsAndTable(websites, "No browsing activity for this date.");
}

function renderPeriodDashboard() {
    if (selectedPeriod === "today") {
        const today = getTodayKey();
        datePicker.value = today;
        renderDashboard(today);
        return;
    }

    const days = Number(selectedPeriod);
    renderDailyChart(days);

    const websiteTotals = {};
    for (let i = 0; i < days; i++) {
        const dailyUsage = usageData[getDateKeyDaysAgo(i)] || {};
        for (const [domain, seconds] of Object.entries(dailyUsage)) {
            websiteTotals[domain] = (websiteTotals[domain] || 0) + seconds;
        }
    }

    const websites = Object.entries(websiteTotals)
        .sort((a, b) => b[1] - a[1]);

    renderChart(websites);
    renderStatsAndTable(websites, "No browsing activity for this period.");
}

function renderWebsiteLimits() {
    limitListElement.innerHTML = "";
    const websites = Object.entries(websiteLimits);

    if (websites.length === 0) {
        const emptyState = document.createElement("div");
        emptyState.className = "limit-empty-state";

        const title = document.createElement("h3");
        title.textContent = "No time limits yet";

        const message = document.createElement("p");
        message.textContent =
            "Add a website and set a daily limit to start managing your browsing time.";

        emptyState.append(title, message);
        limitListElement.appendChild(emptyState);
        return;
    }

    websites.forEach(([domain, minutes]) => {
        const item = document.createElement("div");
        item.className = "limit-item";

        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        const timeText = [
            hours > 0 ? `${hours} hr` : "",
            remainingMinutes > 0 ? `${remainingMinutes} min` : ""
        ].filter(Boolean).join(" ");

        const details = document.createElement("span");
        details.textContent = `${domain} — ${timeText}/day`;

        const removeButton = document.createElement("button");
        removeButton.className = "remove-limit-btn";
        removeButton.textContent = "Remove";

        removeButton.addEventListener("click", async () => {
            delete websiteLimits[domain];
            await chrome.storage.local.set({ limits: websiteLimits });
            renderWebsiteLimits();
        });

        item.append(details, removeButton);
        limitListElement.appendChild(item);
    });
}

function normalizeDomain(input) {
    const value = input.trim().toLowerCase();
    if (!value || /\s/.test(value)) return null;

    try {
        const url = new URL(value.includes("://") ? value : `https://${value}`);
        const domain = url.hostname.replace(/^www\./, "");
        return domain.includes(".") ? domain : null;
    } catch {
        return null;
    }
}

addLimitButton.addEventListener("click", async () => {
    const domain = normalizeDomain(limitDomainInput.value);
    if (!domain) {
        alert("Please enter a valid website domain (e.g., youtube.com).");
        return;
    }

    if (websiteLimits[domain]) {
        alert(`A limit already exists for ${domain}. Remove it first to change it.`);
        return;
    }

    const hours = Number(limitHoursInput.value);
    const minutes = Number(limitMinutesInput.value);
    const totalMinutes = (hours * 60) + minutes;

    if (
        !Number.isInteger(hours) ||
        !Number.isInteger(minutes) ||
        hours < 0 ||
        minutes < 0 ||
        minutes > 59 ||
        totalMinutes < 1 ||
        totalMinutes > 1440
    ) {
        alert("Please enter a valid time limit between 1 minute and 24 hours.");
        return;
    }

    websiteLimits[domain] = totalMinutes;
    await chrome.storage.local.set({ limits: websiteLimits });

    limitDomainInput.value = "";
    limitHoursInput.value = "0";
    limitMinutesInput.value = "30";

    renderWebsiteLimits();
});

// Date picker & period buttons.
datePicker.value = getTodayKey();
datePicker.max = getTodayKey();

datePicker.addEventListener("change", () => {
    selectedPeriod = "today";
    document.querySelectorAll(".period-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.period === "today");
    });
    renderDashboard(datePicker.value);
});

document.querySelectorAll(".period-btn").forEach(button => {
    button.addEventListener("click", () => {
        selectedPeriod = button.dataset.period;
        document.querySelectorAll(".period-btn").forEach(btn => {
            btn.classList.remove("active");
        });
        button.classList.add("active");
        datePicker.disabled = selectedPeriod !== "today";
        renderPeriodDashboard();
    });
});

// Clear buttons.
document.getElementById("clear-today").addEventListener("click", async () => {
    const date = datePicker.value;
    if (!confirm(`Delete all usage data for ${date}?`)) return;

    const response = await chrome.runtime.sendMessage({
        action: "CLEAR_USAGE",
        date
    });

    if (response?.success) {
        delete usageData[date];
        renderDashboard(date);
        renderWeeklySummary();
    }
});

document.getElementById("clear-all").addEventListener("click", async () => {
    if (!confirm("Delete ALL WebTrack usage history? This cannot be undone.")) return;

    const response = await chrome.runtime.sendMessage({
        action: "CLEAR_USAGE",
        all: true
    });

    if (response?.success) {
        usageData = {};
        renderDashboard(datePicker.value);
        renderWeeklySummary();
    }
});

// Load initial data.
async function loadDashboard() {
    const data = await chrome.storage.local.get(["usage", "limits"]);
    usageData = data.usage || {};
    websiteLimits = data.limits || {};

    renderWebsiteLimits();
    renderWeeklySummary();
    renderDashboard(datePicker.value);
}

loadDashboard().catch(error => {
    console.error("WebTrack dashboard error:", error);
    websiteTableElement.textContent = "Unable to load usage data.";
});