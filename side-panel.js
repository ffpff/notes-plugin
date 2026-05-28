// side-panel.js — 侧边栏逻辑

let videoInfo = { title: '未检测到视频', timestamp: '0:00', url: '' };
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
  placeholder: '开始记笔记...\n\n提示：点击「插入时间戳」可记录当前视频进度',
});

// 修复 Chrome 扩展 side panel 中 CodeMirror 复制粘贴失效的问题
const cm = easyMDE.codemirror;
const cmEl = cm.getWrapperElement();

cmEl.addEventListener('keydown', (e) => {
  const isMac = navigator.platform.toUpperCase().includes('MAC');
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if (!mod) return;

  if (e.key === 'c' || e.key === 'C') {
    const selected = cm.getSelection();
    if (selected) {
      navigator.clipboard.writeText(selected).catch(() => {});
      e.stopPropagation();
    }
  } else if (e.key === 'x' || e.key === 'X') {
    const selected = cm.getSelection();
    if (selected) {
      navigator.clipboard.writeText(selected).catch(() => {});
      cm.replaceSelection('');
      e.stopPropagation();
    }
  } else if (e.key === 'v' || e.key === 'V') {
    navigator.clipboard.readText().then((text) => {
      if (text) cm.replaceSelection(text);
    }).catch(() => {});
    e.stopPropagation();
    e.preventDefault();
  }
}, true); // capture 阶段，优先于 CodeMirror 自身处理

// 获取视频信息
function fetchVideoInfo() {
  chrome.runtime.sendMessage({ type: 'GET_VIDEO_INFO' }, (info) => {
    if (chrome.runtime.lastError) return;
    if (info) {
      videoInfo = info;
      document.getElementById('videoTitle').textContent = info.title;
    } else {
      document.getElementById('videoTitle').textContent = '未检测到视频';
    }
  });
}
fetchVideoInfo();

// 刷新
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
