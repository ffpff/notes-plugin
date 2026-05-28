// popup.js

const btnOpen = document.getElementById('btnOpen');

// 初始化：读取当前模式
chrome.storage.local.get('mode', (data) => {
  const mode = data.mode || 'floating';
  const radio = document.querySelector(`input[value="${mode}"]`);
  if (radio) radio.checked = true;
});

// 切换模式
document.querySelectorAll('input[name="mode"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    chrome.runtime.sendMessage({ type: 'SET_MODE', mode: radio.value });
  });
});

// 打开笔记
btnOpen.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'OPEN_NOTES' }, () => window.close());
});
