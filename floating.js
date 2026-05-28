// floating.js — 悬浮窗逻辑

let videoInfo = { title: 'Video Notes', timestamp: '0:00', url: '' };
let minimized = false;
let easyMDE;

// 初始化 EasyMDE
easyMDE = new EasyMDE({
  element: document.getElementById('editor'),
  autofocus: true,
  spellChecker: false,
  status: false,
  toolbar: [
    'bold', 'italic', 'strikethrough', '|',
    'heading-2', 'heading-3', '|',
    'unordered-list', 'ordered-list', '|',
    'link', 'code', 'quote', '|',
    'preview'
  ],
  placeholder: '开始记笔记...\n\n提示：点击 ⏱ 插入当前视频时间戳',
  minHeight: '200px',
});

// 获取视频信息
function fetchVideoInfo() {
  chrome.runtime.sendMessage({ type: 'GET_VIDEO_INFO' }, (info) => {
    if (chrome.runtime.lastError) return;
    if (info) {
      videoInfo = info;
      document.getElementById('videoTitle').textContent = info.title;
    }
  });
}
fetchVideoInfo();

// 最小化/还原
document.getElementById('btnMin').addEventListener('click', () => {
  minimized = !minimized;
  document.body.classList.toggle('minimized', minimized);
  document.getElementById('btnMin').innerHTML = minimized ? '&#9633;' : '&#8212;';
});

// 关闭
document.getElementById('btnClose').addEventListener('click', () => {
  window.parent.postMessage({ type: 'FLOAT_CLOSE' }, '*');
});

// 刷新视频信息
document.getElementById('btnRefresh').addEventListener('click', fetchVideoInfo);

// 插入时间戳（实时获取）
document.getElementById('btnTimestamp').addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'GET_VIDEO_INFO' }, (info) => {
    if (chrome.runtime.lastError) return;
    if (info) videoInfo = info;
    const cm = easyMDE.codemirror;
    cm.replaceRange(`[${videoInfo.timestamp}] `, cm.getCursor());
    cm.focus();
  });
});

// 保存文件
document.getElementById('btnSave').addEventListener('click', () => {
  const content = easyMDE.value();
  if (!content.trim()) {
    alert('笔记内容为空，请先写点什么');
    return;
  }
  const date = new Date().toISOString().slice(0, 10);
  const safeTitle = videoInfo.title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
  const filename = `${safeTitle}_${date}.md`;

  chrome.runtime.sendMessage({ type: 'SAVE_FILE', filename, content }, (res) => {
    if (chrome.runtime.lastError) {
      alert('保存失败：' + chrome.runtime.lastError.message);
    }
  });
});

// 拖拽：通过 postMessage 传位移量给 content.js
const titlebar = document.getElementById('titlebar');
let dragging = false;
let lastX = 0;
let lastY = 0;

titlebar.addEventListener('mousedown', (e) => {
  // 不拦截按钮点击
  if (e.target.tagName === 'BUTTON') return;
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  e.preventDefault();
});

document.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;
  if (dx !== 0 || dy !== 0) {
    window.parent.postMessage({ type: 'FLOAT_DRAG', dx, dy }, '*');
  }
});

document.addEventListener('mouseup', () => { dragging = false; });
