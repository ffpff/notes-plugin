// content.js — 注入悬浮窗 iframe，响应视频信息查询

let floatHost = null;  // 与 floatIframe 同一引用，保留兼容
let floatIframe = null;
let floatVisible = false;
let iframePos = { top: 80, right: 20 };

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'TOGGLE_FLOAT') {
    toggleFloat();
    sendResponse({ ok: true });
  }
  if (msg.type === 'GET_VIDEO_INFO') {
    sendResponse(getVideoInfo());
  }
});

function getVideoInfo() {
  const title = document.title || document.querySelector('h1')?.textContent?.trim() || 'Untitled';

  const video = document.querySelector('video');
  let timestamp = '0:00';
  if (video && !isNaN(video.currentTime)) {
    const t = Math.floor(video.currentTime);
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    timestamp = h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`;
  }

  return { title, timestamp, url: location.href };
}

function toggleFloat() {
  if (!floatHost) {
    createFloat();
  } else {
    floatVisible = !floatVisible;
    floatIframe.style.display = floatVisible ? 'block' : 'none';
  }
}

function createFloat() {
  floatIframe = document.createElement('iframe');
  floatIframe.id = '__video-notes-iframe__';
  floatIframe.src = chrome.runtime.getURL('floating.html');
  floatIframe.style.cssText = [
    'position:fixed',
    `top:${iframePos.top}px`,
    `right:${iframePos.right}px`,
    'width:420px',
    'height:560px',
    'border:none',
    'border-radius:12px',
    'box-shadow:0 8px 32px rgba(0,0,0,0.35)',
    'z-index:2147483647',
    'background:transparent',
  ].join(';');

  floatVisible = true;
  // 直接挂在 body，避免 Shadow DOM 宿主的 fixed 影响 iframe 定位基准
  document.documentElement.appendChild(floatIframe);
  floatHost = floatIframe; // 统一引用
}

// 接收 iframe 内部的拖拽和关闭消息
window.addEventListener('message', (e) => {
  if (!floatIframe) return;

  if (e.data?.type === 'FLOAT_DRAG') {
    // 第一次拖拽时，将 right 定位转换为 left 定位
    const computed = getComputedStyle(floatIframe);
    if (floatIframe.style.right && floatIframe.style.right !== 'auto') {
      floatIframe.style.left = computed.left;
      floatIframe.style.right = 'auto';
    }
    const currentLeft = parseFloat(computed.left) || 0;
    const currentTop = parseFloat(computed.top) || 80;
    floatIframe.style.left = `${currentLeft + e.data.dx}px`;
    floatIframe.style.top = `${currentTop + e.data.dy}px`;
  }

  if (e.data?.type === 'FLOAT_CLOSE') {
    floatIframe.style.display = 'none';
    floatVisible = false;
  }
});
