const TASK_PAGE_PATH = "dist/index.html?pending=1";

async function openOrFocusTaskPage() {
  const targetUrl = chrome.runtime.getURL(TASK_PAGE_PATH);
  const tabs = await chrome.tabs.query({ url: [chrome.runtime.getURL("dist/index.html*"), targetUrl] });

  if (tabs.length > 0) {
    const existingTab = tabs[0];
    await chrome.tabs.update(existingTab.id, { active: true, url: targetUrl });
    if (existingTab.windowId !== undefined) {
      await chrome.windows.update(existingTab.windowId, { focused: true });
    }
    return;
  }

  await chrome.tabs.create({ url: targetUrl, active: true });
}

async function setPendingBadge() {
  await chrome.action.setBadgeBackgroundColor({ color: "#7c3aed" });
  await chrome.action.setBadgeText({ text: "1" });
  await chrome.action.setTitle({ title: "Pomodoro • 1 task pending" });
}

async function clearPendingBadge() {
  await chrome.action.setBadgeText({ text: "" });
  await chrome.action.setTitle({ title: "Pomodoro" });
}

chrome.runtime.onInstalled.addListener(async () => {
  console.log("Pomodoro extension installed");
  await clearPendingBadge();
});

chrome.runtime.onStartup?.addListener(async () => {
  const { pendingTask } = await chrome.storage.local.get("pendingTask");
  if (pendingTask) {
    await setPendingBadge();
  } else {
    await clearPendingBadge();
  }
});

chrome.notifications.onClicked.addListener(async (notificationId) => {
  if (notificationId !== "pomodoro-complete") return;
  await openOrFocusTaskPage();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log("Alarm fired:", alarm);

  if (alarm.name !== "pomodoroTimer") return;

  const result = await chrome.storage.local.get("time");
  const startMillis = result.time;

  console.log("Stored start time:", startMillis);

  if (!startMillis) {
    console.log("No start time found in storage");
    return;
  }

  const pendingTask = {
    startMillis,
    endMillis: Date.now(),
    needsTask: true,
  };

  await chrome.storage.local.set({ pendingTask });
  await setPendingBadge();

  console.log("pendingTask saved:", pendingTask);

  await chrome.notifications.create("pomodoro-complete", {
    type: "basic",
    iconUrl: "icon128.png",
    title: "Pomodoro completed ✅",
    message: "Add the task you just worked on.",
    priority: 2,
  });

  await openOrFocusTaskPage();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "CLEAR_PENDING_BADGE") {
    clearPendingBadge()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  if (message?.type === "OPEN_TASK_PAGE") {
    openOrFocusTaskPage()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  return false;
});
