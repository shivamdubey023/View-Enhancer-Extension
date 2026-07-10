chrome.runtime.onMessage.addListener((message) => {
  let messageAction = message.action;

  if (messageAction === 'open home page') {
    chrome.tabs.create({
      url: './frontend/htmlFiles/index.html'
    });
  } else if (messageAction === 'letsBegin') {
    maintainFreq(message);
  }
});

async function maintainFreq(message) {
  let url = message.videoLink;
  let vTabsVal = parseInt(message.vTabs) || 2;
  let frequencyVal = parseInt(message.frequency) || 20;
  let durationVal = parseInt(message.videoDuration) || 60; // in seconds

  let tabsList = [];
  for (let i = 0; i < vTabsVal; i++) {
    let tab = await chrome.tabs.create({ url: url });
    tabsList.push(tab.id);
  }

  // Store the state
  let alarmName = 'reloadTabs_' + Date.now();
  await chrome.storage.local.set({
    [alarmName]: {
      tabsList: tabsList,
      frequencyVal: frequencyVal,
      durationVal: durationVal
    }
  });

  // Create an alarm
  // durationVal is in seconds. chrome.alarms uses minutes.
  let delayInMinutes = durationVal / 60;
  chrome.alarms.create(alarmName, {
    delayInMinutes: delayInMinutes,
    periodInMinutes: delayInMinutes
  });
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name.startsWith('reloadTabs_')) {
    let data = await chrome.storage.local.get(alarm.name);
    let state = data[alarm.name];
    if (!state) return;

    let tabsList = state.tabsList;
    let frequencyVal = state.frequencyVal;

    // Reload tabs
    for (let i = 0; i < tabsList.length; i++) {
      try {
        await chrome.tabs.reload(tabsList[i]);
      } catch (e) {
        console.log("Tab already closed or error", e);
      }
    }

    frequencyVal--;

    if (frequencyVal <= 0) {
      chrome.alarms.clear(alarm.name);
      for (let i = 0; i < tabsList.length; i++) {
        try {
          await chrome.tabs.remove(tabsList[i]);
        } catch (e) {
          console.log("Tab already closed", e);
        }
      }
      chrome.storage.local.remove(alarm.name);
    } else {
      // Update state
      state.frequencyVal = frequencyVal;
      await chrome.storage.local.set({ [alarm.name]: state });
    }
  }
});
