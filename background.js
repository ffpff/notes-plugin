// background.js — Service Worker
// 路由消息：模式切换、打开笔记、获取视频信息、保存文件

// 发送 TOGGLE_FLOAT，若 content script 未注入则先注入再重试
function toggleFloat(tabId, sendResponse) {
  chrome.tabs.sendMessage(tabId, { type: 'TOGGLE_FLOAT' }, () => {
    if (!chrome.runtime.lastError) {
      sendResponse({ ok: true });
      return;
    }
    // content script 未注入（页面在扩展安装前已打开），先注入再重试
    chrome.scripting.executeScript(
      { target: { tabId }, files: ['content.js'] },
      () => {
        if (chrome.runtime.lastError) {
          sendResponse({ ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        chrome.tabs.sendMessage(tabId, { type: 'TOGGLE_FLOAT' }, () => {
          sendResponse({ ok: true });
        });
      }
    );
  });
}


chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get('mode', (data) => {
    if (!data.mode) chrome.storage.local.set({ mode: 'floating' });
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  switch (msg.type) {

    case 'SET_MODE': {
      chrome.storage.local.set({ mode: msg.mode });
      sendResponse({ ok: true });
      break;
    }

    case 'GET_MODE': {
      chrome.storage.local.get('mode', (data) => {
        sendResponse({ mode: data.mode || 'floating' });
      });
      return true;
    }

    case 'OPEN_NOTES': {
      // return true 必须在同步层，保持 message channel 开放
      chrome.storage.local.get('mode', (data) => {
        const mode = data.mode || 'floating';
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const tab = tabs[0];
          if (!tab) { sendResponse({ ok: false }); return; }

          if (mode === 'sidepanel') {
            chrome.sidePanel.open({ tabId: tab.id }, () => sendResponse({ ok: true }));
          } else {
            toggleFloat(tab.id, sendResponse);
          }
        });
      });
      return true;
    }

    case 'GET_VIDEO_INFO': {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs[0]) { sendResponse(null); return; }
        const tabId = tabs[0].id;
        chrome.tabs.sendMessage(tabId, { type: 'GET_VIDEO_INFO' }, (info) => {
          if (!chrome.runtime.lastError) { sendResponse(info || null); return; }
          // content script 未注入，先注入再查询
          chrome.scripting.executeScript(
            { target: { tabId }, files: ['content.js'] },
            () => {
              if (chrome.runtime.lastError) { sendResponse(null); return; }
              chrome.tabs.sendMessage(tabId, { type: 'GET_VIDEO_INFO' }, (info2) => {
                sendResponse(chrome.runtime.lastError ? null : (info2 || null));
              });
            }
          );
        });
      });
      return true;
    }

    case 'SAVE_FILE': {
      const { filename, content } = msg;
      const dataUrl = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(content);
      chrome.downloads.download(
        { url: dataUrl, filename, saveAs: true },
        (downloadId) => {
          if (chrome.runtime.lastError) {
            sendResponse({ ok: false, error: chrome.runtime.lastError.message });
          } else {
            sendResponse({ ok: true, downloadId });
          }
        }
      );
      return true;
    }
  }
});
