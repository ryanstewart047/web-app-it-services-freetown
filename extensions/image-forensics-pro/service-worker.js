// BridgeTech Image Forensics Service Worker (Manifest V3)

async function setupContextMenus() {
  try {
    await chrome.contextMenus.removeAll();
    chrome.contextMenus.create({
      id: 'bridgetech-forensics-image',
      title: 'Inspect Image with ForensicLens',
      contexts: ['image']
    });
    chrome.contextMenus.create({
      id: 'bridgetech-forensics-page',
      title: 'Scan Page Images with ForensicLens',
      contexts: ['page']
    });
  } catch (err) {
    console.error('Context menu setup failed:', err);
  }
}

function collectDomImages() {
  const urls = new Set();

  for (const img of document.querySelectorAll('img')) {
    const candidate = img.currentSrc || img.src || img.getAttribute('data-src');
    if (candidate && (candidate.startsWith('http://') || candidate.startsWith('https://') || candidate.startsWith('data:image/'))) {
      urls.add(candidate);
    }
  }

  for (const el of document.querySelectorAll('*')) {
    const bg = window.getComputedStyle(el).backgroundImage;
    if (!bg || bg === 'none' || !bg.includes('url(')) continue;
    const matches = bg.matchAll(/url\(["']?(https?:\/\/[^"')]+|data:image\/[^"')]+)["']?\)/gi);
    for (const match of matches) {
      if (match[1]) urls.add(match[1]);
    }
    if (urls.size >= 40) break;
  }

  return Array.from(urls).slice(0, 40);
}

async function scanTabForImages(tabId, windowId, fallbackPageUrl = '') {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: collectDomImages
    });

    const pageImages = Array.isArray(results?.[0]?.result) ? results[0].result : [];
    await chrome.storage.session.set({
      pageImages,
      targetPageUrl: fallbackPageUrl,
      scanError: pageImages.length === 0 ? 'No inspectable web images found on this page.' : '',
      timestamp: Date.now()
    });

    try {
      await chrome.runtime.sendMessage({
        type: 'PAGE_IMAGES_FOUND',
        images: pageImages,
        pageUrl: fallbackPageUrl,
        windowId
      });
    } catch {
      // Side panel may still be initializing and will read session storage on mount.
    }

    return { ok: true, images: pageImages };
  } catch (err) {
    const message = 'This browser system page blocks extensions from scanning images. Try a normal website or drop a local image file.';
    await chrome.storage.session.set({
      pageImages: [],
      scanError: message,
      timestamp: Date.now()
    });

    try {
      await chrome.runtime.sendMessage({
        type: 'SCAN_STATUS',
        level: 'error',
        message
      });
    } catch {}

    console.warn('Unable to scan tab images:', err);
    return { ok: false, error: message };
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (err) {
    console.error('Failed to set panel behavior:', err);
  }
  await setupContextMenus();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab || !tab.id) return;

  // Open side panel first while the click user gesture is active.
  try {
    await chrome.sidePanel.open({ windowId: tab.windowId });
  } catch (err) {
    console.error('Failed to open side panel:', err);
  }

  if (info.menuItemId === 'bridgetech-forensics-image' && info.srcUrl) {
    await chrome.storage.session.set({
      targetImageUrl: info.srcUrl,
      targetPageUrl: info.pageUrl || '',
      scanError: '',
      timestamp: Date.now()
    });

    try {
      await chrome.runtime.sendMessage({
        type: 'INSPECT_IMAGE',
        imageUrl: info.srcUrl,
        pageUrl: info.pageUrl || ''
      });
    } catch {
      // Side panel will pick up targetImageUrl from session storage once loaded.
    }
    return;
  }

  if (info.menuItemId === 'bridgetech-forensics-page') {
    await scanTabForImages(tab.id, tab.windowId, info.pageUrl || '');
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SESSION_TARGET') {
    (async () => {
      try {
        const data = await chrome.storage.session.get([
          'targetImageUrl',
          'pageImages',
          'targetPageUrl',
          'scanError'
        ]);
        sendResponse(data);
      } catch {
        sendResponse({});
      }
    })();
    return true;
  }

  if (message.type === 'SCAN_ACTIVE_TAB') {
    (async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab || !activeTab.id) {
          sendResponse({ ok: false, error: 'No active browser tab found.' });
          return;
        }
        const result = await scanTabForImages(activeTab.id, activeTab.windowId);
        sendResponse(result);
      } catch (err) {
        sendResponse({ ok: false, error: 'Unable to scan the active tab.' });
      }
    })();
    return true;
  }

  if (message.type === 'OPEN_SIDE_PANEL' && sender.tab) {
    (async () => {
      try {
        await chrome.sidePanel.open({ windowId: sender.tab.windowId });
        sendResponse({ success: true });
      } catch {
        sendResponse({ success: false });
      }
    })();
    return true;
  }
});
