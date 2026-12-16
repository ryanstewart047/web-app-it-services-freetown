// BridgeTech ForensicLens — Deterministic Local Image Forensics & AI Detector
// Manifest V3 Side Panel Engine (100% Free Edition — Monetization Disabled Until Later)

let currentImage = null;
let currentBlob = null;
let currentObjectUrl = null;
let currentImageData = null;
let currentFilter = 'normal';
let isShowingSource = false;

// ── Monetization State (Temporarily Disabled — Free Unlimited Access) ───────
const MONETIZATION_ENABLED = false;
let isPro = true;
// let dailyScansUsed = 0;
// const MAX_FREE_SCANS = 5;

// Global Forensic State
let parsedExif = null;
let parsedMetaReport = null;
let parsedEla = null;
let parsedAi = null;
let parsedHash = null;
let parsedLocation = null;
let locationLookupSeq = 0;

// Tag Tables matching full web forensic inspector
const TIFF_TAGS = {
  0x010f: 'Make',
  0x0110: 'Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'DateTime',
  0x8298: 'Copyright',
};

const EXIF_TAGS = {
  0x829a: 'ExposureTime',
  0x829d: 'FNumber',
  0x8822: 'ExposureProgram',
  0x8827: 'ISOSpeedRatings',
  0x9003: 'DateTimeOriginal',
  0x9004: 'DateTimeDigitized',
  0x9204: 'ExposureBiasValue',
  0x9207: 'MeteringMode',
  0x9209: 'Flash',
  0x920a: 'FocalLength',
  0xa002: 'ExifImageWidth',
  0xa003: 'ExifImageHeight',
  0xa403: 'WhiteBalance',
  0xa405: 'FocalLengthIn35mmFilm',
  0xa432: 'LensSpecification',
  0xa434: 'LensModel',
};

const GPS_TAGS = {
  0x0000: 'GPSVersionID',
  0x0001: 'GPSLatitudeRef',
  0x0002: 'GPSLatitude',
  0x0003: 'GPSLongitudeRef',
  0x0004: 'GPSLongitude',
  0x0005: 'GPSAltitudeRef',
  0x0006: 'GPSAltitude',
  0x0007: 'GPSTimeStamp',
  0x000b: 'GPSDOP',
  0x000c: 'GPSSpeedRef',
  0x000d: 'GPSSpeed',
  0x0010: 'GPSImgDirectionRef',
  0x0011: 'GPSImgDirection',
  0x0012: 'GPSMapDatum',
  0x0017: 'GPSDestBearingRef',
  0x0018: 'GPSDestBearing',
  0x001d: 'GPSDateStamp',
  0x001f: 'GPSHPositioningError',
};

const TYPE_BYTE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

// DOM Elements
const statusBanner = document.getElementById('statusBanner');
const tierBadge = document.getElementById('tierBadge');
const tierText = document.getElementById('tierText');
const dropZone = document.getElementById('dropZone');
const dropEmpty = document.getElementById('dropEmpty');
const dropLoaded = document.getElementById('dropLoaded');
const fileInput = document.getElementById('fileInput');
const imageUrlInput = document.getElementById('imageUrlInput');
const btnFetchUrl = document.getElementById('btnFetchUrl');
const btnPickFile = document.getElementById('btnPickFile');
const btnScanPage = document.getElementById('btnScanPage');
const btnUploadNew = document.getElementById('btnUploadNew');
const btnScanPageLoaded = document.getElementById('btnScanPageLoaded');
const sourceImage = document.getElementById('sourceImage');
const forensicCanvas = document.getElementById('forensicCanvas');
const btnToggleSource = document.getElementById('btnToggleSource');
const btnResetImage = document.getElementById('btnResetImage');
const metaDim = document.getElementById('metaDim');
const metaSize = document.getElementById('metaSize');
const metaFormat = document.getElementById('metaFormat');

// Page Images Gallery
const pageImagesSection = document.getElementById('pageImagesSection');
const pageImagesCount = document.getElementById('pageImagesCount');
const pageImagesGrid = document.getElementById('pageImagesGrid');
const btnClearPageImages = document.getElementById('btnClearPageImages');

// Tabs
const navTabs = document.querySelectorAll('.nav-tab');
const tabPanes = document.querySelectorAll('.tab-pane');

// ELA Elements
const elaQualitySlider = document.getElementById('elaQualitySlider');
const elaQualityVal = document.getElementById('elaQualityVal');
const elaScaleSlider = document.getElementById('elaScaleSlider');
const elaScaleVal = document.getElementById('elaScaleVal');
const btnRunEla = document.getElementById('btnRunEla');

// AI Elements
const btnRunAiScan = document.getElementById('btnRunAiScan');
const aiProbText = document.getElementById('aiProbText');
const aiProgressBar = document.getElementById('aiProgressBar');

// Export Elements
const btnExportReport = document.getElementById('btnExportReport');

// ── Initialization ────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await initFreeEditionState();
  initTabNavigation();
  initDragAndDrop();
  initControls();
  await restoreSessionTarget();
});

function showStatus(message, level = 'info') {
  if (!statusBanner) return;
  if (!message) {
    statusBanner.className = 'status-banner hidden';
    statusBanner.textContent = '';
    return;
  }
  statusBanner.textContent = message;
  statusBanner.className = `status-banner status-${level}`;
}

async function restoreSessionTarget() {
  try {
    const session = await chrome.runtime.sendMessage({ type: 'GET_SESSION_TARGET' });
    if (session?.scanError) {
      showStatus(session.scanError, 'error');
    }
    if (Array.isArray(session?.pageImages) && session.pageImages.length > 0) {
      renderPageImagesGallery(session.pageImages);
    }
    if (session?.targetImageUrl) {
      await loadImageFromUrl(session.targetImageUrl);
    }
  } catch {
    // Session storage empty on cold open — normal.
  }
}

// Listen for runtime messages from Service Worker
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'INSPECT_IMAGE' && msg.imageUrl) {
    showStatus('');
    loadImageFromUrl(msg.imageUrl);
  } else if (msg.type === 'PAGE_IMAGES_FOUND' && Array.isArray(msg.images)) {
    if (msg.images.length === 0) {
      showStatus('No inspectable images were found on that page.', 'info');
      renderPageImagesGallery([]);
    } else {
      showStatus(`Found ${msg.images.length} image(s) on the page. Select any thumbnail to inspect.`, 'success');
      renderPageImagesGallery(msg.images);
    }
  } else if (msg.type === 'SCAN_STATUS' && msg.message) {
    showStatus(msg.message, msg.level || 'info');
  }
});

// ── Edition Status (Monetization Disabled) ───────────────────────────────────
async function initFreeEditionState() {
  if (!MONETIZATION_ENABLED) {
    isPro = true;
    if (tierBadge) tierBadge.classList.add('free-unlimited');
    if (tierText) tierText.textContent = 'FREE UNLIMITED';
    return;
  }

  /* PAYMENT OPTION TEMPORARILY DISABLED — RE-ENABLE WHEN MONETIZING
  const sync = await chrome.storage.sync.get(['proLicenseKey', 'proExpiry']);
  const local = await chrome.storage.local.get(['scanDate', 'scansCount']);
  ...
  */
}

async function recordScanUsage() {
  return true;
}

// ── Tab Navigation ───────────────────────────────────────────────────────────
function initTabNavigation() {
  navTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      navTabs.forEach((t) => t.classList.remove('active'));
      tabPanes.forEach((p) => p.classList.remove('active'));

      tab.classList.add('active');
      const targetPane = document.getElementById(`pane-${tab.dataset.tab}`);
      if (targetPane) targetPane.classList.add('active');
    });
  });
}

// ── Drag & Drop / Input Handlers ─────────────────────────────────────────────
function initDragAndDrop() {
  dropZone.addEventListener('click', (e) => {
    if (
      e.target.closest('button') ||
      e.target.closest('input')
    ) {
      return;
    }
    if (!currentImage) fileInput.click();
  });

  if (btnPickFile) {
    btnPickFile.addEventListener('click', () => fileInput.click());
  }

  if (btnUploadNew) {
    btnUploadNew.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });
  }

  const runActivePageScan = async () => {
    showStatus('Scanning open tab for photos...', 'info');
    try {
      const res = await chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB' });
      if (res?.ok && Array.isArray(res.images)) {
        if (res.images.length === 0) {
          showStatus('No photos were found on this page.', 'info');
        } else {
          showStatus(`Found ${res.images.length} photo(s) on this page. Tap one to check it.`, 'success');
        }
        renderPageImagesGallery(res.images);
      } else if (res?.error) {
        showStatus(res.error, 'error');
      }
    } catch {
      showStatus('Could not scan this page. Right-click a photo directly instead.', 'error');
    }
  };

  if (btnScanPage) {
    btnScanPage.addEventListener('click', runActivePageScan);
  }

  if (btnScanPageLoaded) {
    btnScanPageLoaded.addEventListener('click', (e) => {
      e.stopPropagation();
      runActivePageScan();
    });
  }

  if (btnClearPageImages) {
    btnClearPageImages.addEventListener('click', async () => {
      renderPageImagesGallery([]);
      try {
        await chrome.storage.session.set({ pageImages: [], scanError: '' });
      } catch {}
    });
  }

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = '';
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      loadFile(file);
    } else if (file) {
      showStatus('Please drop an image file (JPEG, PNG, WebP, AVIF, GIF).', 'error');
    }
  });

  btnFetchUrl.addEventListener('click', () => {
    const url = imageUrlInput.value.trim();
    if (!url) {
      showStatus('Paste a valid https:// or http:// image URL first.', 'error');
      return;
    }
    loadImageFromUrl(url);
  });

  imageUrlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      btnFetchUrl.click();
    }
  });

  btnResetImage.addEventListener('click', (e) => {
    e.stopPropagation();
    resetState();
  });

  btnToggleSource.addEventListener('click', (e) => {
    e.stopPropagation();
    isShowingSource = !isShowingSource;
    sourceImage.classList.toggle('hidden', !isShowingSource);
    forensicCanvas.classList.toggle('hidden', isShowingSource);
    btnToggleSource.textContent = isShowingSource ? '🔬 Analysis' : '👁 Original';
  });
}

function initControls() {
  elaQualitySlider.addEventListener('input', () => {
    elaQualityVal.textContent = `${elaQualitySlider.value}%`;
  });
  elaScaleSlider.addEventListener('input', () => {
    elaScaleVal.textContent = `${elaScaleSlider.value}x`;
  });

  btnRunEla.addEventListener('click', () => runErrorLevelAnalysis());
  btnRunAiScan.addEventListener('click', () => runAiDeepfakeScan());
  btnExportReport.addEventListener('click', () => exportForensicDossier());

  document.querySelectorAll('.btn-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-filter').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      applyColorFilter(btn.dataset.filter);
    });
  });

  /* PAYMENT MODAL HANDLERS TEMPORARILY DISABLED
  if (btnOpenUpgrade) btnOpenUpgrade.addEventListener('click', openUpgradeModal);
  ...
  */
}

function renderPageImagesGallery(images) {
  if (!pageImagesSection || !pageImagesGrid || !pageImagesCount) return;
  pageImagesGrid.replaceChildren();

  if (!Array.isArray(images) || images.length === 0) {
    pageImagesSection.classList.add('hidden');
    pageImagesCount.textContent = '0';
    return;
  }

  pageImagesCount.textContent = String(images.length);
  pageImagesSection.classList.remove('hidden');

  for (const url of images) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'page-thumb-btn';
    btn.title = url;
    btn.addEventListener('click', () => loadImageFromUrl(url));

    const img = document.createElement('img');
    img.src = url;
    img.alt = 'Detected webpage image';
    img.className = 'page-thumb-img';
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      btn.remove();
      pageImagesCount.textContent = String(pageImagesGrid.children.length);
      if (pageImagesGrid.children.length === 0) {
        pageImagesSection.classList.add('hidden');
      }
    });

    btn.appendChild(img);
    pageImagesGrid.appendChild(btn);
  }
}

// ── Image Loading (CORS-Free Extension Blob Pipeline) ────────────────────────
function revokeCurrentObjectUrl() {
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
}

function resetAnalysisSignals() {
  locationLookupSeq += 1;
  parsedExif = null;
  parsedMetaReport = null;
  parsedEla = null;
  parsedAi = null;
  parsedHash = null;
  parsedLocation = null;
  currentFilter = 'normal';

  document.querySelectorAll('.btn-filter').forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === 'normal');
  });

  document.getElementById('signalEla').textContent = 'Running...';
  document.getElementById('signalEla').style.color = '';
  document.getElementById('signalAi').textContent = 'Running...';
  document.getElementById('signalAi').style.color = '';
  document.getElementById('signalExif').textContent = 'Scanning...';
  document.getElementById('signalExif').style.color = '';
  document.getElementById('signalSoftware').textContent = 'None';
  document.getElementById('signalSoftware').style.color = '';
  document.getElementById('signalSource').textContent = '-';
  const locEl = document.getElementById('signalLocation');
  if (locEl) {
    locEl.textContent = 'Checking GPS...';
    locEl.style.color = '';
  }
  document.getElementById('signalHash').textContent = '-';
  aiProbText.textContent = '0%';
  aiProgressBar.style.width = '0%';
  ['dotDiffusion', 'dotFrequency', 'dotSymmetry', 'dotNoise'].forEach((id) => {
    const dot = document.getElementById(id);
    if (dot) dot.className = 'ind-dot';
  });
}

async function loadFile(file) {
  showStatus('');
  resetAnalysisSignals();
  revokeCurrentObjectUrl();

  currentBlob = file;
  metaSize.textContent = formatBytes(file.size);
  metaFormat.textContent = file.type.split('/')[1]?.toUpperCase() || 'IMAGE';

  try {
    const buffer = await file.arrayBuffer();
    extractAllBinaryMetadata(file, buffer);
    await computeHashFromBuffer(buffer);
    currentObjectUrl = URL.createObjectURL(file);
    await processLoadedImage(currentObjectUrl);
  } catch (err) {
    console.error('Error loading local file:', err);
    showStatus('Could not decode this image file. Please try JPEG, PNG, or WebP.', 'error');
  }
}

async function loadImageFromUrl(url) {
  if (!url) return;
  showStatus('Fetching image bytes locally for pixel & EXIF forensics...', 'info');
  imageUrlInput.value = url;
  resetAnalysisSignals();
  revokeCurrentObjectUrl();

  metaFormat.textContent = 'WEB IMAGE';
  metaSize.textContent = 'Loading...';

  try {
    const parsedUrl = new URL(url);
    if (!['http:', 'https:', 'data:', 'blob:'].includes(parsedUrl.protocol)) {
      showStatus('Unsupported URL scheme. Use http://, https://, or a local image file.', 'error');
      return;
    }
  } catch {
    showStatus('Invalid URL format.', 'error');
    return;
  }

  try {
    // Fetching via extension host permissions avoids CORS canvas tainting on any site.
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const blob = await res.blob();
    if (!blob || blob.size === 0) {
      throw new Error('Empty image payload');
    }

    currentBlob = blob;
    metaSize.textContent = formatBytes(blob.size);
    const detectedType = blob.type?.split('/')[1]?.toUpperCase();
    if (detectedType) {
      metaFormat.textContent = detectedType.replace('+XML', '');
    }

    const buffer = await blob.arrayBuffer();
    const syntheticName = deriveFilenameFromUrl(url, blob.type);
    const fileObj = new File([blob], syntheticName, {
      type: blob.type || 'image/jpeg',
      lastModified: Date.now()
    });

    extractAllBinaryMetadata(fileObj, buffer);
    await computeHashFromBuffer(buffer);
    currentObjectUrl = URL.createObjectURL(blob);
    await processLoadedImage(currentObjectUrl);
    showStatus('');
  } catch (err) {
    console.error('Image fetch failed:', err);
    showStatus('Could not download raw bytes from this host (site blocked fetch or non-image response). Try saving the image and dropping the file here.', 'error');
  }
}

function deriveFilenameFromUrl(url, mime) {
  try {
    if (url.startsWith('data:')) {
      const ext = (mime || 'image/png').split('/')[1] || 'png';
      return `pasted-image.${ext}`;
    }
    const pathname = new URL(url).pathname;
    const base = pathname.split('/').filter(Boolean).pop();
    return base || 'web-image.jpg';
  } catch {
    return 'web-image.jpg';
  }
}

function processLoadedImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      currentImage = img;
      sourceImage.src = src;
      metaDim.textContent = `${img.naturalWidth} × ${img.naturalHeight} px`;

      dropEmpty.classList.add('hidden');
      dropLoaded.classList.remove('hidden');

      // Cap working canvas max dimension at 1600px to stay fast and responsive on high-MP photos.
      const maxDim = 1600;
      const scale = Math.max(img.naturalWidth, img.naturalHeight) > maxDim
        ? maxDim / Math.max(img.naturalWidth, img.naturalHeight)
        : 1;
      const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
      const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

      forensicCanvas.width = targetW;
      forensicCanvas.height = targetH;
      const ctx = forensicCanvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, targetW, targetH);
      currentImageData = ctx.getImageData(0, 0, targetW, targetH);

      forensicCanvas.classList.remove('hidden');
      sourceImage.classList.add('hidden');
      isShowingSource = false;
      btnToggleSource.textContent = '👁 Original';

      await runAiDeepfakeScan({ silentEla: true });
      await runErrorLevelAnalysis();
      resolve();
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function resetState() {
  locationLookupSeq += 1;
  revokeCurrentObjectUrl();
  currentImage = null;
  currentBlob = null;
  currentImageData = null;
  parsedExif = null;
  parsedMetaReport = null;
  parsedEla = null;
  parsedAi = null;
  parsedHash = null;
  parsedLocation = null;

  showStatus('');
  dropLoaded.classList.add('hidden');
  dropEmpty.classList.remove('hidden');
  imageUrlInput.value = '';
  sourceImage.src = '';

  document.getElementById('verdictScore').textContent = '0%';
  document.getElementById('verdictTitle').textContent = 'Ready to Check a Photo';
  document.getElementById('verdictDesc').textContent = 'Upload a photo or right-click any picture online to check if it is real, edited, or AI-made.';
  document.getElementById('verdictCircle').className = 'verdict-score-circle';
  document.getElementById('signalHash').textContent = '-';
  document.getElementById('signalSource').textContent = '-';
  const locEl = document.getElementById('signalLocation');
  if (locEl) {
    locEl.textContent = 'No GPS';
    locEl.style.color = '';
  }
  document.getElementById('signalEla').textContent = 'Pending Scan';
  document.getElementById('signalEla').style.color = '';
  document.getElementById('signalAi').textContent = 'Pending Scan';
  document.getElementById('signalAi').style.color = '';
  document.getElementById('signalExif').textContent = 'Unknown';
  document.getElementById('signalExif').style.color = '';
  document.getElementById('signalSoftware').textContent = 'None';
  document.getElementById('signalSoftware').style.color = '';
  aiProbText.textContent = '0%';
  aiProgressBar.style.width = '0%';
  ['dotDiffusion', 'dotFrequency', 'dotSymmetry', 'dotNoise'].forEach((id) => {
    const dot = document.getElementById(id);
    if (dot) dot.className = 'ind-dot';
  });

  const exifContainer = document.getElementById('exifTableContainer');
  exifContainer.replaceChildren();
  const emptyExif = document.createElement('div');
  emptyExif.className = 'empty-state';
  emptyExif.textContent = 'No metadata extracted yet.';
  exifContainer.appendChild(emptyExif);

  const gpsContent = document.getElementById('gpsContent');
  gpsContent.replaceChildren();
  const emptyGps = document.createElement('div');
  emptyGps.className = 'empty-state';
  emptyGps.textContent = 'No GPS location data found in this photo.';
  gpsContent.appendChild(emptyGps);
}

// ── Binary EXIF, PNG & XMP/C2PA Metadata Parsers ─────────────────────────────

function readAscii(view, offset, count) {
  const bytes = [];
  for (let i = 0; i < count && offset + i < view.byteLength; i++) {
    const val = view.getUint8(offset + i);
    if (val === 0) break;
    bytes.push(val);
  }
  return new TextDecoder('latin1').decode(new Uint8Array(bytes)).trim();
}

function readExifValue(view, tiffStart, entryOffset, littleEndian) {
  const type = view.getUint16(entryOffset + 2, littleEndian);
  const count = view.getUint32(entryOffset + 4, littleEndian);
  const typeSize = TYPE_BYTE_SIZE[type];
  if (!typeSize || count > 100000) return undefined;

  const byteLength = typeSize * count;
  const valueOffset = byteLength <= 4 ? entryOffset + 8 : tiffStart + view.getUint32(entryOffset + 8, littleEndian);
  if (valueOffset < 0 || valueOffset + byteLength > view.byteLength) return undefined;

  if (type === 2) return readAscii(view, valueOffset, count);
  if (type === 7) return count <= 8 ? Array.from(new Uint8Array(view.buffer, view.byteOffset + valueOffset, count)) : `${count} bytes`;

  const values = [];
  for (let i = 0; i < count; i++) {
    const offset = valueOffset + i * typeSize;
    if (type === 1) values.push(view.getUint8(offset));
    if (type === 3) values.push(view.getUint16(offset, littleEndian));
    if (type === 4) values.push(view.getUint32(offset, littleEndian));
    if (type === 5) {
      const num = view.getUint32(offset, littleEndian);
      const den = view.getUint32(offset + 4, littleEndian);
      values.push(den ? num / den : 0);
    }
    if (type === 9) values.push(view.getInt32(offset, littleEndian));
    if (type === 10) {
      const num = view.getInt32(offset, littleEndian);
      const den = view.getInt32(offset + 4, littleEndian);
      values.push(den ? num / den : 0);
    }
  }
  return values.length === 1 ? values[0] : values;
}

function readIfd(view, tiffStart, ifdOffset, littleEndian, tagMap, values, rawTags) {
  const absoluteOffset = tiffStart + ifdOffset;
  if (absoluteOffset < 0 || absoluteOffset + 2 > view.byteLength) return {};

  const entryCount = view.getUint16(absoluteOffset, littleEndian);
  const pointers = {};

  for (let i = 0; i < entryCount; i++) {
    const entryOffset = absoluteOffset + 2 + i * 12;
    if (entryOffset + 12 > view.byteLength) break;

    const tag = view.getUint16(entryOffset, littleEndian);
    const value = readExifValue(view, tiffStart, entryOffset, littleEndian);
    const tagName = tagMap[tag] || `Tag 0x${tag.toString(16).padStart(4, '0')}`;

    if (tag === 0x8769 || tag === 0x8825 || tag === 0xa005) {
      pointers[tag] = view.getUint32(entryOffset + 8, littleEndian);
    }

    if (tagMap[tag] && value !== undefined) {
      values[tagName] = value;
      rawTags.push({ label: tagName, value: String(value) });
    }
  }
  return pointers;
}

function gpsToDecimal(value, ref) {
  let decimal;
  if (Array.isArray(value)) {
    if (value.length < 3 || typeof ref !== 'string') return undefined;
    const d = Number(value[0]);
    const m = Number(value[1]);
    const s = Number(value[2]);
    if (!Number.isFinite(d) || !Number.isFinite(m) || !Number.isFinite(s)) return undefined;
    decimal = Math.abs(d) + m / 60 + s / 3600;
  } else if (typeof value === 'number' && Number.isFinite(value)) {
    decimal = value;
  } else {
    return undefined;
  }

  if (!Number.isFinite(decimal) || Math.abs(decimal) > 180) return undefined;
  const normRef = typeof ref === 'string' ? ref.trim().toUpperCase() : '';
  if (normRef.startsWith('S') || normRef.startsWith('W')) return -Math.abs(decimal);
  if (normRef.startsWith('N') || normRef.startsWith('E')) return Math.abs(decimal);
  return typeof ref === 'string' && normRef ? undefined : decimal;
}

function formatDms(decimal, isLat) {
  if (!Number.isFinite(decimal)) return '';
  const hemi = isLat ? (decimal >= 0 ? 'N' : 'S') : (decimal >= 0 ? 'E' : 'W');
  const abs = Math.abs(decimal);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = ((minFloat - min) * 60).toFixed(2);
  return `${deg}° ${String(min).padStart(2, '0')}' ${sec.padStart(5, '0')}" ${hemi}`;
}

function formatCompassHeading(deg, ref) {
  if (!Number.isFinite(deg)) return '';
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(normalized / 45) % 8];
  const normRef = typeof ref === 'string' ? ref.trim().toUpperCase() : '';
  const refLabel = normRef === 'M' ? 'Magnetic North' : normRef === 'T' ? 'True North' : '';
  return refLabel ? `${Math.round(normalized)}° ${cardinal} (${refLabel})` : `${Math.round(normalized)}° ${cardinal}`;
}

function formatGpsTimestamp(dateStr, timeArr) {
  const datePart = typeof dateStr === 'string' && dateStr.trim() ? dateStr.trim().replace(/:/g, '-') : '';
  let timePart = '';
  if (Array.isArray(timeArr) && timeArr.length >= 3) {
    const h = Number(timeArr[0]);
    const m = Number(timeArr[1]);
    const s = Number(timeArr[2]);
    if (Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s)) {
      timePart = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(m)).padStart(2, '0')}:${String(Math.floor(s)).padStart(2, '0')} UTC`;
    }
  }
  return [datePart, timePart].filter(Boolean).join(' ');
}

function encodePlusCode(latitude, longitude) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return '';
  const alphabet = '23456789CFGHJMPQRVWX';
  const clampedLat = Math.max(-90, Math.min(90, latitude));
  const normLon = ((((longitude + 180) % 360) + 360) % 360) - 180;
  let latInt = Math.min(180 * 8000 - 1, Math.floor((clampedLat + 90) * 8000 + 1e-9));
  let lonInt = Math.min(360 * 8000 - 1, Math.floor((normLon + 180) * 8000 + 1e-9));

  const pairs = [];
  for (let i = 0; i < 5; i++) {
    const latDigit = alphabet[latInt % 20];
    const lonDigit = alphabet[lonInt % 20];
    pairs.unshift(`${latDigit}${lonDigit}`);
    latInt = Math.floor(latInt / 20);
    lonInt = Math.floor(lonInt / 20);
  }
  return `${pairs.slice(0, 4).join('')}+${pairs[4]}`;
}

function parseXmpCoordinate(rawVal) {
  if (typeof rawVal !== 'string' || !rawVal.trim()) return undefined;
  const trimmed = rawVal.trim();
  const hemiMatch = trimmed.match(/([NSEW])$/i);
  const hemi = hemiMatch ? hemiMatch[1].toUpperCase() : '';
  const body = hemiMatch ? trimmed.slice(0, -1).trim() : trimmed;
  const parts = body.split(',').map((p) => Number(p.trim())).filter((n) => Number.isFinite(n));
  if (parts.length === 0) return undefined;

  let decimal;
  if (parts.length === 1) {
    decimal = parts[0];
  } else if (parts.length === 2) {
    decimal = Math.abs(parts[0]) + parts[1] / 60;
    if (parts[0] < 0) decimal = -decimal;
  } else {
    decimal = Math.abs(parts[0]) + parts[1] / 60 + parts[2] / 3600;
    if (parts[0] < 0) decimal = -decimal;
  }
  if (!Number.isFinite(decimal) || Math.abs(decimal) > 180) return undefined;
  if (hemi === 'S' || hemi === 'W') return -Math.abs(decimal);
  if (hemi === 'N' || hemi === 'E') return Math.abs(decimal);
  return decimal;
}

function parseXmpGpsFromText(text) {
  if (typeof text !== 'string' || !text.includes('GPS')) return undefined;
  const readTag = (name) => {
    const elMatch = text.match(new RegExp(`<${name}>([^<]+)</${name}>`, 'i'));
    if (elMatch) return elMatch[1].trim();
    const attrMatch = text.match(new RegExp(`${name}=["']([^"']+)["']`, 'i'));
    return attrMatch ? attrMatch[1].trim() : '';
  };

  const lat = parseXmpCoordinate(readTag('exif:GPSLatitude'));
  const lon = parseXmpCoordinate(readTag('exif:GPSLongitude'));
  if (lat === undefined || lon === undefined || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return undefined;
  }

  let altitude;
  const altRaw = readTag('exif:GPSAltitude');
  if (altRaw) {
    if (altRaw.includes('/')) {
      const [num, den] = altRaw.split('/').map(Number);
      if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) altitude = num / den;
    } else {
      const parsedAlt = Number(altRaw);
      if (Number.isFinite(parsedAlt)) altitude = parsedAlt;
    }
  }

  const altRef = readTag('exif:GPSAltitudeRef');
  const dirRaw = readTag('exif:GPSImgDirection');
  let heading;
  if (dirRaw && dirRaw.includes('/')) {
    const [num, den] = dirRaw.split('/').map(Number);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) heading = num / den;
  } else if (dirRaw && Number.isFinite(Number(dirRaw))) {
    heading = Number(dirRaw);
  }

  return {
    latitude: lat,
    longitude: lon,
    altitude,
    altitudeBelowSeaLevel: altRef === '1',
    heading,
    headingRef: readTag('exif:GPSImgDirectionRef') || undefined,
    source: 'XMP Metadata',
  };
}

function parseTiffExifBlock(buffer, exifStart, byteLength) {
  if (exifStart < 0 || byteLength < 8 || exifStart + byteLength > buffer.byteLength) return null;
  const view = new DataView(buffer, exifStart, byteLength);
  const endian = readAscii(view, 0, 2);
  const littleEndian = endian === 'II';
  if (!littleEndian && endian !== 'MM') return null;
  if (view.getUint16(2, littleEndian) !== 42) return null;

  const values = {};
  const rawTags = [];
  const ifd0Offset = view.getUint32(4, littleEndian);
  const pointers = readIfd(view, 0, ifd0Offset, littleEndian, TIFF_TAGS, values, rawTags);
  if (pointers[0x8769]) readIfd(view, 0, pointers[0x8769], littleEndian, EXIF_TAGS, values, rawTags);
  if (pointers[0x8825]) readIfd(view, 0, pointers[0x8825], littleEndian, GPS_TAGS, values, rawTags);

  const lat = gpsToDecimal(values.GPSLatitude, values.GPSLatitudeRef);
  const lon = gpsToDecimal(values.GPSLongitude, values.GPSLongitudeRef);
  const hasCoords = lat !== undefined && lon !== undefined && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

  return {
    make: typeof values.Make === 'string' ? values.Make : undefined,
    model: typeof values.Model === 'string' ? values.Model : undefined,
    software: typeof values.Software === 'string' ? values.Software : undefined,
    lensModel: typeof values.LensModel === 'string' ? values.LensModel : undefined,
    dateTime: typeof values.DateTime === 'string' ? values.DateTime : undefined,
    dateTimeOriginal: typeof values.DateTimeOriginal === 'string' ? values.DateTimeOriginal : undefined,
    exposureTime: values.ExposureTime,
    fNumber: values.FNumber,
    iso: values.ISOSpeedRatings,
    focalLength: values.FocalLength,
    gps: hasCoords
      ? {
          latitude: lat,
          longitude: lon,
          altitude: typeof values.GPSAltitude === 'number' && Number.isFinite(values.GPSAltitude) ? values.GPSAltitude : undefined,
          altitudeBelowSeaLevel: Number(values.GPSAltitudeRef) === 1,
          accuracyMeters: typeof values.GPSHPositioningError === 'number' && Number.isFinite(values.GPSHPositioningError) ? values.GPSHPositioningError : undefined,
          dop: typeof values.GPSDOP === 'number' && Number.isFinite(values.GPSDOP) ? values.GPSDOP : undefined,
          heading: typeof values.GPSImgDirection === 'number' && Number.isFinite(values.GPSImgDirection) ? values.GPSImgDirection : undefined,
          headingRef: typeof values.GPSImgDirectionRef === 'string' ? values.GPSImgDirectionRef : undefined,
          speed: typeof values.GPSSpeed === 'number' && Number.isFinite(values.GPSSpeed) ? values.GPSSpeed : undefined,
          speedRef: typeof values.GPSSpeedRef === 'string' ? values.GPSSpeedRef : undefined,
          gpsDate: typeof values.GPSDateStamp === 'string' ? values.GPSDateStamp : undefined,
          gpsTime: Array.isArray(values.GPSTimeStamp) ? values.GPSTimeStamp : undefined,
          datum: typeof values.GPSMapDatum === 'string' ? values.GPSMapDatum : undefined,
          source: 'EXIF GPS IFD',
        }
      : undefined,
    rawTags,
  };
}

function parseJpegExifBuffer(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;

  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    const length = (bytes[offset + 2] << 8) + bytes[offset + 3];
    if (length < 2) break;

    if (marker === 0xe1 && offset + 2 + length <= bytes.length) {
      const header = new TextDecoder('latin1').decode(bytes.slice(offset + 4, offset + 10));
      if (header === 'Exif\0\0') {
        const exifStart = offset + 10;
        return parseTiffExifBlock(buffer, exifStart, offset + 2 + length - exifStart);
      }
    }
    offset += 2 + length;
  }
  return null;
}

function parseWebpExifBuffer(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 16) return null;
  const riff = new TextDecoder('latin1').decode(bytes.slice(0, 4));
  const webp = new TextDecoder('latin1').decode(bytes.slice(8, 12));
  if (riff !== 'RIFF' || webp !== 'WEBP') return null;

  const view = new DataView(buffer);
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunkId = new TextDecoder('latin1').decode(bytes.slice(offset, offset + 4));
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    if (chunkId === 'EXIF' && dataStart + chunkSize <= bytes.length) {
      const sig = new TextDecoder('latin1').decode(bytes.slice(dataStart, dataStart + 6));
      const tiffStart = sig === 'Exif\0\0' ? dataStart + 6 : dataStart;
      return parseTiffExifBlock(buffer, tiffStart, chunkSize - (tiffStart - dataStart));
    }
    offset = dataStart + chunkSize + (chunkSize % 2);
  }
  return null;
}

function parsePngTextChunks(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 16) return {};
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) return {};

  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const textEntries = {};
  let offset = 8;

  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset, false);
    const type = new TextDecoder('latin1').decode(bytes.slice(offset + 4, offset + 8));
    const dataStart = offset + 8;
    if (dataStart + length > bytes.length) break;

    if (type === 'tEXt' || type === 'iTXt') {
      const chunkBytes = bytes.slice(dataStart, dataStart + Math.min(length, 8192));
      const nullIdx = chunkBytes.indexOf(0);
      if (nullIdx > 0) {
        const key = decoder.decode(chunkBytes.slice(0, nullIdx)).trim();
        const val = decoder.decode(chunkBytes.slice(nullIdx + 1)).replace(/\0+/g, ' ').trim();
        if (key && val) textEntries[key] = val.slice(0, 300);
      }
    } else if (type === 'eXIf') {
      const parsed = parseTiffExifBlock(buffer, dataStart, length);
      if (parsed) parsedExif = parsed;
    } else if (type === 'IEND') {
      break;
    }

    offset = dataStart + length + 4;
  }

  return textEntries;
}

function inferImageSource(file, exif, pngMeta) {
  const evidence = [exif?.make, exif?.model, exif?.software, pngMeta?.Software, pngMeta?.Source]
    .filter(Boolean)
    .join(' / ');
  const haystack = evidence.toLowerCase();

  if (haystack.includes('iphone')) return { label: 'Apple iPhone camera', confidence: 'High', evidence };
  if (haystack.includes('ipad')) return { label: 'Apple iPad camera', confidence: 'High', evidence };
  if (haystack.includes('apple')) return { label: 'Apple device camera', confidence: 'Medium', evidence };

  const androidBrands = ['samsung', 'google', 'pixel', 'huawei', 'honor', 'tecno', 'infinix', 'itel', 'xiaomi', 'redmi', 'oppo', 'vivo', 'oneplus', 'motorola', 'sony mobile'];
  if (androidBrands.some((brand) => haystack.includes(brand)) || /\bsm-[a-z0-9]/i.test(exif?.model || '')) {
    return { label: 'Android device camera', confidence: 'High', evidence };
  }

  const cameraBrands = ['canon', 'nikon', 'fujifilm', 'olympus', 'panasonic', 'leica', 'pentax', 'kodak', 'gopro', 'dji', 'sony'];
  if (cameraBrands.some((brand) => haystack.includes(brand))) {
    return { label: 'Dedicated camera / drone', confidence: 'High', evidence };
  }

  if (haystack.includes('whatsapp') || haystack.includes('instagram') || haystack.includes('facebook')) {
    return { label: 'Social media re-encoded export', confidence: 'Medium', evidence };
  }

  if (exif?.rawTags?.length) {
    return { label: 'Camera / hardware metadata detected', confidence: 'Medium', evidence: `${exif.rawTags.length} EXIF tags` };
  }

  return { label: 'Web export / Metadata stripped', confidence: 'Low', evidence: 'No camera hardware tags' };
}

function extractAllBinaryMetadata(file, buffer) {
  parsedExif = parseJpegExifBuffer(buffer) || parseWebpExifBuffer(buffer);
  const pngMeta = parsePngTextChunks(buffer);
  const exif = parsedExif;

  const tags = {};
  tags['File Name'] = file.name;
  tags['File Size'] = formatBytes(file.size);
  tags['MIME Type'] = file.type || 'image/jpeg';

  const srcInference = inferImageSource(file, exif, pngMeta);
  document.getElementById('signalSource').textContent = srcInference.label;

  // Scan header + embedded XMP / C2PA / PNG text blocks cleanly
  const scanHead = new TextDecoder('latin1').decode(
    new Uint8Array(buffer.slice(0, Math.min(buffer.byteLength, 250000)))
  );
  const combinedText = `${scanHead}\n${Object.entries(pngMeta).map(([k, v]) => `${k}:${v}`).join('\n')}`.toLowerCase();

  const aiSignatures = [
    { name: 'IPTC Algorithmic AI (C2PA / XMP)', keys: ['trainedalgorithmicmedia', 'compositewithtrainedalgorithmicmedia', 'digitalcapture'] },
    { name: 'OpenAI / DALL-E / ChatGPT', keys: ['dall-e', 'dalle', 'openai', 'gpt-4o', 'chatgpt', 'sora'] },
    { name: 'Google Imagen / Gemini', keys: ['imagen', 'made with google ai', 'synthid'] },
    { name: 'Midjourney', keys: ['midjourney', 'mj_'] },
    { name: 'Stable Diffusion / ComfyUI', keys: ['stable diffusion', 'stablediffusion', 'automatic1111', 'comfyui', 'negative prompt:'] },
    { name: 'Flux / Black Forest Labs', keys: ['flux.1', 'black forest labs'] },
    { name: 'Adobe Firefly', keys: ['adobe firefly', 'firefly'] },
    { name: 'Leonardo.Ai', keys: ['leonardo.ai'] },
  ];

  let detectedAi = null;
  for (const item of aiSignatures) {
    const matched = item.keys.find((k) => {
      if (k === 'digitalcapture') return false; // camera tag, not AI
      return combinedText.includes(k) || file.name.toLowerCase().includes(k);
    });
    if (matched) {
      detectedAi = item.name;
      break;
    }
  }

  if (combinedText.includes('c2pa') || combinedText.includes('jumb')) {
    tags['Content Credentials'] = 'C2PA Manifest Embedded';
  }

  if (detectedAi) {
    tags['AI Generator Signature'] = detectedAi;
    parsedAi = { isAi: true, engine: detectedAi, confidence: 94, fromMetadata: true };
  }

  const editors = [
    { name: 'Adobe Photoshop', key: 'photoshop' },
    { name: 'GIMP', key: 'gimp' },
    { name: 'Canva', key: 'canva' },
    { name: 'Affinity Photo', key: 'affinity' },
    { name: 'Adobe Lightroom', key: 'lightroom' },
    { name: 'Snapseed', key: 'snapseed' },
    { name: 'CapCut', key: 'capcut' },
    { name: 'Picsart', key: 'picsart' },
  ];

  let detectedEditor = null;
  for (const ed of editors) {
    if (combinedText.includes(ed.key)) {
      detectedEditor = ed.name;
      tags['Software Signature'] = ed.name;
      document.getElementById('signalSoftware').textContent = ed.name;
      document.getElementById('signalSoftware').style.color = 'var(--accent-amber)';
      break;
    }
  }

  if (exif) {
    if (exif.make) tags['Camera Make'] = exif.make;
    if (exif.model) tags['Camera Model'] = exif.model;
    if (exif.lensModel) tags['Lens Model'] = exif.lensModel;
    if (exif.dateTimeOriginal) tags['Capture Date'] = exif.dateTimeOriginal;
    if (exif.exposureTime) {
      tags['Exposure Time'] =
        typeof exif.exposureTime === 'number' && exif.exposureTime > 0 && exif.exposureTime < 1
          ? `1/${Math.round(1 / exif.exposureTime)}s`
          : `${exif.exposureTime}s`;
    }
    if (exif.fNumber) tags['Aperture (F-Stop)'] = `f/${exif.fNumber}`;
    if (exif.iso) tags['ISO Speed'] = `ISO ${exif.iso}`;
    if (exif.focalLength) tags['Focal Length'] = `${exif.focalLength} mm`;

    const exifEl = document.getElementById('signalExif');
    exifEl.textContent = exif.make && exif.model ? `${exif.make} ${exif.model}` : 'Hardware EXIF Present';
    exifEl.style.color = 'var(--accent-green)';
  } else {
    const exifEl = document.getElementById('signalExif');
    exifEl.textContent = 'No Camera EXIF (Stripped)';
    exifEl.style.color = 'var(--text-muted)';
  }

  for (const [k, v] of Object.entries(pngMeta)) {
    tags[`PNG:${k}`] = v;
  }

  const effectiveGps = exif?.gps || parseXmpGpsFromText(scanHead);
  if (effectiveGps) {
    if (!parsedExif) parsedExif = { gps: effectiveGps };
    else if (!parsedExif.gps) parsedExif.gps = effectiveGps;

    const latStr = effectiveGps.latitude.toFixed(6);
    const lonStr = effectiveGps.longitude.toFixed(6);
    tags['GPS Coordinates'] = `${latStr}, ${lonStr}`;
    const plusCode = encodePlusCode(effectiveGps.latitude, effectiveGps.longitude);
    if (plusCode) tags['Plus Code'] = plusCode;
    if (effectiveGps.accuracyMeters !== undefined) {
      tags['GPS Accuracy'] = `±${effectiveGps.accuracyMeters.toFixed(1)} m`;
    }
    if (effectiveGps.heading !== undefined) {
      tags['Camera Direction'] = formatCompassHeading(effectiveGps.heading, effectiveGps.headingRef);
    }
    const gpsTimeText = formatGpsTimestamp(effectiveGps.gpsDate, effectiveGps.gpsTime);
    if (gpsTimeText) tags['GPS Time (UTC)'] = gpsTimeText;
  }

  parsedMetaReport = { tags, hasExif: Boolean(exif), detectedAi, detectedEditor };
  renderExifTable(tags);

  const seq = ++locationLookupSeq;
  if (effectiveGps) {
    const locEl = document.getElementById('signalLocation');
    if (locEl) {
      locEl.textContent = `Finding place (${effectiveGps.latitude.toFixed(4)}, ${effectiveGps.longitude.toFixed(4)})...`;
      locEl.style.color = 'var(--accent-cyan)';
    }
    renderGpsCard(effectiveGps, { status: 'loading' }, seq);
    resolvePreciseGpsLocation(effectiveGps, seq);
  } else {
    const locEl = document.getElementById('signalLocation');
    if (locEl) {
      locEl.textContent = 'No GPS';
      locEl.style.color = 'var(--text-muted)';
    }
    renderGpsCard(undefined);
  }
}

function renderExifTable(tags) {
  const container = document.getElementById('exifTableContainer');
  container.replaceChildren();

  const entries = Object.entries(tags);
  if (entries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No metadata extracted yet.';
    container.appendChild(empty);
    return;
  }

  const table = document.createElement('table');
  table.className = 'exif-table';
  for (const [k, v] of entries) {
    const tr = document.createElement('tr');
    const tdKey = document.createElement('td');
    tdKey.className = 'exif-key';
    tdKey.textContent = k;

    const tdVal = document.createElement('td');
    tdVal.className = 'exif-val';
    tdVal.textContent = String(v);

    tr.appendChild(tdKey);
    tr.appendChild(tdVal);
    table.appendChild(tr);
  }
  container.appendChild(table);
}

async function fetchReverseGeocodePrimary(lat, lon, signal) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1&accept-language=en`;
  const res = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);
  const data = await res.json();
  if (!data || data.error) throw new Error(data?.error || 'No address data');

  const addr = data.address || {};
  const street = [addr.house_number, addr.road || addr.pedestrian || addr.footway || addr.path].filter(Boolean).join(' ');
  const landmark = (data.name && data.name !== street ? data.name : '') || addr.amenity || addr.building || addr.tourism || addr.shop || '';
  const neighborhood = addr.neighbourhood || addr.suburb || addr.quarter || addr.residential || addr.hamlet || '';
  const city = addr.city || addr.town || addr.village || addr.municipality || addr.county || addr.state_district || '';
  const state = addr.state || addr.region || '';
  const country = addr.country || '';
  const headlineParts = [landmark || street || neighborhood, city || state, country].filter(Boolean);

  return {
    provider: 'OpenStreetMap Nominatim',
    headline: headlineParts.join(', ') || data.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
    fullAddress: data.display_name || headlineParts.join(', '),
    landmark,
    street,
    neighborhood,
    city,
    state,
    postcode: addr.postcode || '',
    country,
    countryCode: (addr.country_code || '').toUpperCase(),
    plusCode: encodePlusCode(lat, lon),
  };
}

async function fetchReverseGeocodeFallback(lat, lon, signal) {
  const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`BigDataCloud HTTP ${res.status}`);
  const data = await res.json();
  if (!data || (!data.city && !data.locality && !data.countryName)) {
    throw new Error('No fallback address data');
  }

  const neighborhood = data.locality && data.locality !== data.city ? data.locality : '';
  const city = data.city || data.locality || '';
  const state = data.principalSubdivision || '';
  const country = data.countryName || '';
  const parts = [neighborhood, city, state, country].filter(Boolean);

  return {
    provider: 'BigDataCloud',
    headline: [neighborhood || city, state, country].filter(Boolean).join(', '),
    fullAddress: parts.join(', '),
    landmark: '',
    street: '',
    neighborhood,
    city,
    state,
    postcode: data.postcode || '',
    country,
    countryCode: (data.countryCode || '').toUpperCase(),
    plusCode: data.plusCode || encodePlusCode(lat, lon),
  };
}

async function resolvePreciseGpsLocation(gps, seq) {
  if (!gps || !Number.isFinite(gps.latitude) || !Number.isFinite(gps.longitude)) return;
  const lat = gps.latitude;
  const lon = gps.longitude;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    let location = null;
    try {
      location = await fetchReverseGeocodePrimary(lat, lon, controller.signal);
    } catch {
      location = await fetchReverseGeocodeFallback(lat, lon, controller.signal);
    }

    if (seq !== locationLookupSeq) return;
    parsedLocation = location;

    const locEl = document.getElementById('signalLocation');
    if (locEl) {
      locEl.textContent = location.headline;
      locEl.style.color = 'var(--accent-cyan)';
    }

    if (parsedMetaReport?.tags) {
      parsedMetaReport.tags['Location Taken'] = location.headline;
      if (location.fullAddress && location.fullAddress !== location.headline) {
        parsedMetaReport.tags['Full Street Address'] = location.fullAddress;
      }
      renderExifTable(parsedMetaReport.tags);
    }

    renderGpsCard(gps, { status: 'resolved', location }, seq);
  } catch (err) {
    if (seq !== locationLookupSeq) return;
    const plusCode = encodePlusCode(lat, lon);
    parsedLocation = {
      provider: 'Offline GPS Only',
      headline: `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
      fullAddress: '',
      plusCode,
    };
    const locEl = document.getElementById('signalLocation');
    if (locEl) {
      locEl.textContent = `${lat.toFixed(5)}, ${lon.toFixed(5)} (Offline)`;
      locEl.style.color = 'var(--accent-amber)';
    }
    renderGpsCard(gps, { status: 'error', error: err?.message || 'Address lookup unavailable' }, seq);
  } finally {
    clearTimeout(timeoutId);
  }
}

function appendGpsRow(table, label, value) {
  if (!value) return;
  const tr = document.createElement('tr');
  const th = document.createElement('th');
  th.textContent = label;
  const td = document.createElement('td');
  td.textContent = String(value);
  tr.appendChild(th);
  tr.appendChild(td);
  table.appendChild(tr);
}

function renderGpsCard(gps, geoState = null, seq = locationLookupSeq) {
  const gpsContent = document.getElementById('gpsContent');
  gpsContent.replaceChildren();

  if (!gps || !Number.isFinite(gps.latitude) || !Number.isFinite(gps.longitude)) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No GPS location data found in this photo. Social apps often erase location tags when sending images.';
    gpsContent.appendChild(empty);
    return;
  }

  const lat = gps.latitude.toFixed(6);
  const lon = gps.longitude.toFixed(6);
  const dmsText = `${formatDms(gps.latitude, true)}, ${formatDms(gps.longitude, false)}`;
  const plusCode = geoState?.location?.plusCode || encodePlusCode(gps.latitude, gps.longitude);

  const wrap = document.createElement('div');
  wrap.className = 'gps-meta-wrap';

  const addrBox = document.createElement('div');
  addrBox.className = 'gps-address-box';

  const kicker = document.createElement('div');
  kicker.className = 'gps-address-kicker';
  const primary = document.createElement('div');
  primary.className = 'gps-address-primary';
  const full = document.createElement('div');
  full.className = 'gps-address-full';

  if (geoState?.status === 'resolved' && geoState.location) {
    const loc = geoState.location;
    kicker.textContent = `Exact Place Found (${loc.provider})`;
    primary.textContent = loc.headline;
    if (loc.fullAddress && loc.fullAddress !== loc.headline) {
      full.textContent = loc.fullAddress;
    }
  } else if (geoState?.status === 'loading') {
    kicker.textContent = 'Finding Street Address...';
    primary.textContent = `Coordinates: ${lat}, ${lon}`;
    full.textContent = 'Looking up nearby street, town, and country from photo GPS.';
  } else if (geoState?.status === 'error') {
    kicker.textContent = 'Coordinates Found (Address Lookup Unavailable)';
    primary.textContent = `${lat}, ${lon}`;
    full.textContent = 'Could not reach the map service right now. You can retry or open the pin in Google Maps below.';
  } else {
    kicker.textContent = 'GPS Coordinates Found';
    primary.textContent = `${lat}, ${lon}`;
  }

  addrBox.appendChild(kicker);
  addrBox.appendChild(primary);
  if (full.textContent) addrBox.appendChild(full);
  wrap.appendChild(addrBox);

  const table = document.createElement('table');
  table.className = 'gps-detail-table';

  if (geoState?.status === 'resolved' && geoState.location) {
    const loc = geoState.location;
    appendGpsRow(table, 'Landmark / Spot', loc.landmark);
    appendGpsRow(table, 'Street / Road', loc.street);
    appendGpsRow(table, 'Area / Suburb', loc.neighborhood);
    appendGpsRow(table, 'City / Town', loc.city);
    appendGpsRow(table, 'State / Region', loc.state);
    appendGpsRow(table, 'Country', [loc.country, loc.postcode].filter(Boolean).join(' • '));
  }

  appendGpsRow(table, 'Decimal Coords', `${lat}, ${lon}`);
  appendGpsRow(table, 'DMS Coords', dmsText);
  appendGpsRow(table, 'Plus Code', plusCode);

  if (gps.accuracyMeters !== undefined) {
    appendGpsRow(table, 'GPS Accuracy', `Within ±${gps.accuracyMeters.toFixed(1)} meters`);
  } else if (gps.dop !== undefined) {
    appendGpsRow(table, 'GPS Signal Quality', `DOP ${gps.dop.toFixed(1)}`);
  }

  if (gps.altitude !== undefined && Number.isFinite(Number(gps.altitude))) {
    const seaLabel = gps.altitudeBelowSeaLevel ? 'below sea level' : 'above sea level';
    appendGpsRow(table, 'Elevation', `${Number(gps.altitude).toFixed(1)} m ${seaLabel}`);
  }

  if (gps.heading !== undefined) {
    appendGpsRow(table, 'Camera Facing', formatCompassHeading(gps.heading, gps.headingRef));
  }

  if (gps.speed !== undefined) {
    const unitMap = { K: 'km/h', M: 'mph', N: 'knots' };
    const unit = unitMap[String(gps.speedRef || 'K').toUpperCase()] || 'km/h';
    appendGpsRow(table, 'Movement Speed', `${gps.speed.toFixed(1)} ${unit}`);
  }

  const timeText = formatGpsTimestamp(gps.gpsDate, gps.gpsTime);
  if (timeText) appendGpsRow(table, 'GPS Clock (UTC)', timeText);
  if (gps.source) appendGpsRow(table, 'Tag Source', gps.source);

  wrap.appendChild(table);

  const actions = document.createElement('div');
  actions.className = 'gps-actions-row';

  const gmapLink = document.createElement('a');
  gmapLink.href = `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lon}`)}`;
  gmapLink.target = '_blank';
  gmapLink.rel = 'noopener noreferrer';
  gmapLink.className = 'gps-map-link';
  gmapLink.textContent = 'Google Maps ↗';
  actions.appendChild(gmapLink);

  const osmLink = document.createElement('a');
  osmLink.href = `https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(lon)}#map=18/${encodeURIComponent(lat)}/${encodeURIComponent(lon)}`;
  osmLink.target = '_blank';
  osmLink.rel = 'noopener noreferrer';
  osmLink.className = 'gps-map-link secondary';
  osmLink.textContent = 'OpenStreetMap ↗';
  actions.appendChild(osmLink);

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'gps-copy-btn';
  copyBtn.textContent = 'Copy Coords';
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`${lat}, ${lon}`);
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = 'Copy Coords';
      }, 1500);
    } catch {
      copyBtn.textContent = `${lat}, ${lon}`;
    }
  });
  actions.appendChild(copyBtn);

  if (geoState?.status === 'error') {
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'gps-copy-btn';
    retryBtn.textContent = 'Retry Address';
    retryBtn.addEventListener('click', async () => {
      renderGpsCard(gps, { status: 'loading' }, seq);
      await resolvePreciseGpsLocation(gps, seq);
    });
    actions.appendChild(retryBtn);
  }

  wrap.appendChild(actions);
  gpsContent.appendChild(wrap);
}

// ── Forensic Analysis Engines ────────────────────────────────────────────────

// 1. Error Level Analysis (ELA with 8×8 localized block anomaly scoring)
async function runErrorLevelAnalysis() {
  if (!currentImage || !forensicCanvas || !currentImageData) return;

  const quality = parseInt(elaQualitySlider.value, 10) / 100;
  const scale = parseInt(elaScaleSlider.value, 10);
  const w = forensicCanvas.width;
  const h = forensicCanvas.height;
  const ctx = forensicCanvas.getContext('2d', { willReadFrequently: true });

  ctx.putImageData(currentImageData, 0, 0);
  const jpegUrl = forensicCanvas.toDataURL('image/jpeg', quality);

  const compressedImg = await new Promise((resolve, reject) => {
    const tmp = new Image();
    tmp.onload = () => resolve(tmp);
    tmp.onerror = reject;
    tmp.src = jpegUrl;
  });

  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
  offCtx.drawImage(compressedImg, 0, 0, w, h);
  const compData = offCtx.getImageData(0, 0, w, h);

  const orig = currentImageData.data;
  const comp = compData.data;
  const outData = ctx.createImageData(w, h);
  const blockSize = 8;
  const bxCount = Math.max(1, Math.floor(w / blockSize));
  const byCount = Math.max(1, Math.floor(h / blockSize));
  const blockMeans = new Float32Array(bxCount * byCount);

  let totalRawDiff = 0;
  for (let y = 0; y < h; y++) {
    const by = Math.min(byCount - 1, Math.floor(y / blockSize));
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dr = Math.abs(orig[idx] - comp[idx]);
      const dg = Math.abs(orig[idx + 1] - comp[idx + 1]);
      const db = Math.abs(orig[idx + 2] - comp[idx + 2]);
      const raw = (dr + dg + db) / 3;
      totalRawDiff += raw;

      const bx = Math.min(bxCount - 1, Math.floor(x / blockSize));
      blockMeans[by * bxCount + bx] += raw;

      outData.data[idx] = Math.min(255, dr * scale);
      outData.data[idx + 1] = Math.min(255, dg * scale);
      outData.data[idx + 2] = Math.min(255, db * scale);
      outData.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(outData, 0, 0);
  forensicCanvas.classList.remove('hidden');
  sourceImage.classList.add('hidden');
  isShowingSource = false;
  btnToggleSource.textContent = '👁 Original';

  const pxPerBlock = blockSize * blockSize;
  const globalMean = totalRawDiff / Math.max(1, w * h);

  let varianceSum = 0;
  let outlierBlocks = 0;
  let maxBlockMean = 0;

  for (let b = 0; b < blockMeans.length; b++) {
    const bm = blockMeans[b] / pxPerBlock;
    if (bm > maxBlockMean) maxBlockMean = bm;
    const delta = bm - globalMean;
    varianceSum += delta * delta;
    if (bm > Math.max(3.5, globalMean * 2.35)) {
      outlierBlocks++;
    }
  }

  const blockStdDev = Math.sqrt(varianceSum / Math.max(1, blockMeans.length));
  const outlierRatio = outlierBlocks / Math.max(1, blockMeans.length);

  // Localized block disparity weighs heavier than pure global brightness.
  const elaScore = Math.min(
    100,
    Math.round(blockStdDev * 11 + outlierRatio * 240 + Math.min(20, globalMean * 2.2))
  );
  parsedEla = { elaScore, globalMean, blockStdDev, outlierRatio, maxBlockMean };

  const signalEla = document.getElementById('signalEla');
  if (elaScore >= 55) {
    signalEla.textContent = `High Block Anomaly (${elaScore}%) — Localized Edit Suspected`;
    signalEla.style.color = 'var(--accent-red)';
  } else if (elaScore >= 28) {
    signalEla.textContent = `Moderate Block Variance (${elaScore}%)`;
    signalEla.style.color = 'var(--accent-amber)';
  } else {
    signalEla.textContent = `Uniform Compression (${elaScore}%)`;
    signalEla.style.color = 'var(--accent-green)';
  }

  updateCompositeVerdict();
}

// 2. Deterministic AI & Manipulation Detector (Zero Math.random)
async function runAiDeepfakeScan({ silentEla = false } = {}) {
  if (!currentImage || !currentImageData || !forensicCanvas) return;

  const w = forensicCanvas.width;
  const h = forensicCanvas.height;
  const data = currentImageData.data;

  let smoothPixels = 0;
  let periodicHits = 0;
  let chromaMismatch = 0;
  let chromaSamples = 0;
  let sampleCount = 0;

  // Measure 16×16 grid patch noise variance across interior pixels.
  const patchSize = 16;
  const cols = Math.max(1, Math.floor((w - 2) / patchSize));
  const rows = Math.max(1, Math.floor((h - 2) / patchSize));
  const patchNoise = [];

  for (let py = 0; py < rows; py++) {
    for (let px = 0; px < cols; px++) {
      let patchSum = 0;
      let patchPixels = 0;
      const startY = 1 + py * patchSize;
      const startX = 1 + px * patchSize;

      for (let y = startY; y < startY + patchSize && y < h - 1; y += 2) {
        for (let x = startX; x < startX + patchSize && x < w - 1; x += 2) {
          const i = (y * w + x) * 4;
          const iLeft = i - 4;
          const iRight = i + 4;
          const iUp = ((y - 1) * w + x) * 4;
          const iDown = ((y + 1) * w + x) * 4;

          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          const lumL = 0.299 * data[iLeft] + 0.587 * data[iLeft + 1] + 0.114 * data[iLeft + 2];
          const lumR = 0.299 * data[iRight] + 0.587 * data[iRight + 1] + 0.114 * data[iRight + 2];
          const lumU = 0.299 * data[iUp] + 0.587 * data[iUp + 1] + 0.114 * data[iUp + 2];
          const lumD = 0.299 * data[iDown] + 0.587 * data[iDown + 1] + 0.114 * data[iDown + 2];

          const laplacian = Math.abs(4 * lum - lumL - lumR - lumU - lumD);
          sampleCount++;
          patchPixels++;
          patchSum += laplacian;

          if (laplacian < 4.5) smoothPixels++;

          // Alternating checkerboard signature (adjacent residuals opposing sign cleanly)
          const dx1 = lum - lumL;
          const dx2 = lumR - lum;
          if (Math.abs(dx1) > 3 && dx1 * dx2 < -9) periodicHits++;

          // Chroma vs Luma edge tracking on boundaries
          if (Math.abs(lumR - lumL) > 18) {
            const crDiff = Math.abs((data[iRight] - data[iRight + 1]) - (data[iLeft] - data[iLeft + 1]));
            if (crDiff < 3.5) chromaMismatch++;
            chromaSamples++;
          }
        }
      }

      if (patchPixels > 0) {
        patchNoise.push(patchSum / patchPixels);
      }
    }
  }

  const smoothRatio = smoothPixels / Math.max(1, sampleCount);
  const periodicRatio = periodicHits / Math.max(1, sampleCount);
  const chromaFlatRatio = chromaSamples > 10 ? chromaMismatch / chromaSamples : 0.35;

  const meanPatchNoise = patchNoise.reduce((acc, v) => acc + v, 0) / Math.max(1, patchNoise.length);
  const patchVar =
    patchNoise.reduce((acc, v) => acc + (v - meanPatchNoise) ** 2, 0) / Math.max(1, patchNoise.length);
  const patchStd = Math.sqrt(patchVar);

  const diffusionScore = Math.min(35, Math.max(0, Math.round((smoothRatio - 0.32) * 58)));
  const spectralScore = Math.min(25, Math.round(periodicRatio * 140));
  const chromaScore = Math.min(20, Math.round(chromaFlatRatio * 24));
  const noiseScore = meanPatchNoise < 8.5 && patchStd < 6 ? 18 : patchStd > 14 ? 10 : 4;
  const exifPenalty = parsedMetaReport?.hasExif ? -14 : 10;

  const pixelAiScore = Math.min(92, Math.max(4, diffusionScore + spectralScore + chromaScore + noiseScore + exifPenalty));
  const finalAiScore = parsedAi?.fromMetadata ? Math.max(pixelAiScore, parsedAi.confidence) : pixelAiScore;

  parsedAi = {
    ...(parsedAi || {}),
    isAi: finalAiScore >= 55,
    confidence: finalAiScore,
    smoothRatio,
    periodicRatio,
    chromaFlatRatio,
    meanPatchNoise,
  };

  aiProbText.textContent = `${finalAiScore}%`;
  aiProgressBar.style.width = `${finalAiScore}%`;

  const dotDiffusion = document.getElementById('dotDiffusion');
  const dotFreq = document.getElementById('dotFrequency');
  const dotSym = document.getElementById('dotSymmetry');
  const dotNoise = document.getElementById('dotNoise');

  dotDiffusion.className = smoothRatio > 0.56 ? 'ind-dot active-danger' : 'ind-dot active-safe';
  dotFreq.className = periodicRatio > 0.08 ? 'ind-dot active-danger' : 'ind-dot active-safe';
  dotSym.className = chromaFlatRatio > 0.55 ? 'ind-dot active-danger' : 'ind-dot active-safe';
  dotNoise.className = meanPatchNoise < 8.5 || patchStd > 14 ? 'ind-dot active-danger' : 'ind-dot active-safe';

  const signalAi = document.getElementById('signalAi');
  if (parsedAi.fromMetadata && parsedAi.engine) {
    signalAi.textContent = `${parsedAi.engine} (${finalAiScore}%)`;
    signalAi.style.color = 'var(--accent-red)';
  } else if (finalAiScore >= 60) {
    signalAi.textContent = `High AI / Synthetic Likelihood (${finalAiScore}%)`;
    signalAi.style.color = 'var(--accent-red)';
  } else if (finalAiScore >= 35) {
    signalAi.textContent = `Possible AI / Heavy Retouch (${finalAiScore}%)`;
    signalAi.style.color = 'var(--accent-amber)';
  } else {
    signalAi.textContent = `Optical / Camera-Like (${finalAiScore}%)`;
    signalAi.style.color = 'var(--accent-green)';
  }

  if (!silentEla) {
    updateCompositeVerdict();
  }
}

// 3. Color Channel, 2D Sobel Edge Pass & Noise Residual Filters
function applyColorFilter(filter) {
  if (!currentImage || !currentImageData || !forensicCanvas) return;
  currentFilter = filter;
  const ctx = forensicCanvas.getContext('2d', { willReadFrequently: true });
  const w = forensicCanvas.width;
  const h = forensicCanvas.height;
  const src = currentImageData.data;
  const out = ctx.createImageData(w, h);
  const dst = out.data;

  if (filter === 'edges' || filter === 'noise') {
    const lum = new Float32Array(w * h);
    for (let i = 0, p = 0; i < src.length; i += 4, p++) {
      lum[p] = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
    }

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        let val = 0;

        if (filter === 'edges') {
          const gx =
            -lum[p - w - 1] + lum[p - w + 1] -
            2 * lum[p - 1] + 2 * lum[p + 1] -
            lum[p + w - 1] + lum[p + w + 1];
          const gy =
            -lum[p - w - 1] - 2 * lum[p - w] - lum[p - w + 1] +
            lum[p + w - 1] + 2 * lum[p + w] + lum[p + w + 1];
          val = Math.min(255, Math.round(Math.sqrt(gx * gx + gy * gy) * 1.1));
        } else {
          // Laplacian high-pass noise residual amplified for splice detection
          const lap = Math.abs(4 * lum[p] - lum[p - 1] - lum[p + 1] - lum[p - w] - lum[p + w]);
          val = Math.min(255, Math.round(lap * 6));
        }

        const idx = p * 4;
        dst[idx] = val;
        dst[idx + 1] = val;
        dst[idx + 2] = val;
        dst[idx + 3] = 255;
      }
    }
  } else {
    for (let i = 0; i < src.length; i += 4) {
      const r = src[i];
      const g = src[i + 1];
      const b = src[i + 2];
      const a = src[i + 3];

      if (filter === 'normal') {
        dst[i] = r; dst[i + 1] = g; dst[i + 2] = b; dst[i + 3] = a;
      } else if (filter === 'red') {
        dst[i] = r; dst[i + 1] = 0; dst[i + 2] = 0; dst[i + 3] = a;
      } else if (filter === 'green') {
        dst[i] = 0; dst[i + 1] = g; dst[i + 2] = 0; dst[i + 3] = a;
      } else if (filter === 'blue') {
        dst[i] = 0; dst[i + 1] = 0; dst[i + 2] = b; dst[i + 3] = a;
      } else if (filter === 'luminance') {
        const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        dst[i] = l; dst[i + 1] = l; dst[i + 2] = l; dst[i + 3] = a;
      } else if (filter === 'solarise') {
        dst[i] = r > 128 ? 255 - r : r;
        dst[i + 1] = g > 128 ? 255 - g : g;
        dst[i + 2] = b > 128 ? 255 - b : b;
        dst[i + 3] = a;
      }
    }
  }

  ctx.putImageData(out, 0, 0);
  forensicCanvas.classList.remove('hidden');
  sourceImage.classList.add('hidden');
  isShowingSource = false;
  btnToggleSource.textContent = '👁 Original';
}

// 4. Cryptographic SHA-256 Hash (From Exact Original File Buffer)
async function computeHashFromBuffer(buffer) {
  try {
    const hashBuf = await crypto.subtle.digest('SHA-256', buffer);
    const hashArr = Array.from(new Uint8Array(hashBuf));
    const hashHex = hashArr.map((b) => b.toString(16).padStart(2, '0')).join('');
    parsedHash = hashHex;
    const hashEl = document.getElementById('signalHash');
    hashEl.textContent = `${hashHex.slice(0, 14)}...${hashHex.slice(-8)}`;
    hashEl.title = hashHex;
  } catch {
    document.getElementById('signalHash').textContent = 'Unavailable';
  }
}

function updateCompositeVerdict() {
  const aiScore = parsedAi?.confidence ?? 0;
  const elaScore = parsedEla?.elaScore ?? 0;
  const editorPenalty = parsedMetaReport?.detectedEditor ? 14 : 0;
  const exifBonus = parsedMetaReport?.hasExif ? -8 : 6;

  let composite = Math.round(aiScore * 0.52 + elaScore * 0.42 + editorPenalty + exifBonus);
  if (parsedAi?.fromMetadata) {
    composite = Math.max(composite, parsedAi.confidence);
  }
  composite = Math.max(4, Math.min(98, composite));

  const scoreEl = document.getElementById('verdictScore');
  const circle = document.getElementById('verdictCircle');
  const titleEl = document.getElementById('verdictTitle');
  const descEl = document.getElementById('verdictDesc');

  scoreEl.textContent = `${composite}%`;

  if (composite >= 58) {
    circle.className = 'verdict-score-circle danger';
    titleEl.textContent = 'High Chance of Editing or AI';
    descEl.textContent = 'Strong signs of editing or AI generation were found. Open the ELA and AI Scan tabs to inspect closer.';
  } else if (composite >= 30) {
    circle.className = 'verdict-score-circle warning';
    titleEl.textContent = 'Signs of Editing or Re-Saving';
    descEl.textContent = 'Some editing signs, missing camera info, or app saves were found.';
  } else {
    circle.className = 'verdict-score-circle clean';
    titleEl.textContent = 'Looks Like a Real Photo';
    descEl.textContent = 'No strong signs of editing or AI generation were found.';
  }
}

// ── Report Export (Free & Escaped) ───────────────────────────────────────────
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function exportForensicDossier() {
  if (!currentImage) {
    showStatus('Please load an image first before exporting a forensic report.', 'error');
    return;
  }

  const includeSnapshot = document.getElementById('chkIncludeEla')?.checked;
  const includeExif = document.getElementById('chkIncludeExif')?.checked;
  const includeAi = document.getElementById('chkIncludeAi')?.checked;
  const includeHash = document.getElementById('chkIncludeHash')?.checked;

  const hash = parsedHash || document.getElementById('signalHash').textContent;
  const snapshotDataUrl = includeSnapshot && forensicCanvas ? forensicCanvas.toDataURL('image/png') : '';

  const metadataRows = includeExif && parsedMetaReport?.tags
    ? Object.entries(parsedMetaReport.tags)
        .map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
        .join('')
    : '';

  const reportHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Forensic Dossier — BridgeTech IT Services</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 36px; background: #fff; color: #111; line-height: 1.6; max-width: 900px; margin: 0 auto; }
    .header { border-bottom: 3px solid #040e40; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
    .title { font-size: 22px; font-weight: bold; color: #040e40; }
    .sub { color: #dc2626; font-weight: bold; font-size: 11px; letter-spacing: 1.5px; }
    .badge { background: #040e40; color: #fff; padding: 6px 12px; border-radius: 6px; font-size: 11px; font-weight: bold; }
    .section { margin-bottom: 24px; }
    .section-title { font-size: 15px; font-weight: bold; border-bottom: 1px solid #ddd; padding-bottom: 6px; margin-bottom: 10px; color: #040e40; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
    td, th { border: 1px solid #e5e7eb; padding: 7px 10px; text-align: left; }
    th { background: #f8fafc; width: 34%; }
    .hash-box { font-family: monospace; background: #f1f5f9; padding: 10px; border-radius: 6px; font-size: 11px; word-break: break-all; }
    .snapshot { max-width: 100%; max-height: 420px; border: 1px solid #e2e8f0; border-radius: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">BRIDGETECH FORENSIC DOSSIER</div>
      <div class="sub">IMAGE AUTHENTICITY &amp; METADATA REPORT</div>
    </div>
    <div><span class="badge">FORENSIC AUDIT</span></div>
  </div>

  <div class="section">
    <div class="section-title">1. Target Details</div>
    <table>
      <tr><th>Audit Date (UTC)</th><td>${escapeHtml(new Date().toUTCString())}</td></tr>
      <tr><th>Analyzed Dimensions</th><td>${escapeHtml(metaDim.textContent)}</td></tr>
      <tr><th>Inferred Source</th><td>${escapeHtml(document.getElementById('signalSource').textContent)}</td></tr>
      <tr><th>Location Taken</th><td>${escapeHtml(document.getElementById('signalLocation')?.textContent || 'No GPS')}</td></tr>
      ${parsedExif?.gps ? `<tr><th>Exact GPS Pin</th><td>${escapeHtml(`${parsedExif.gps.latitude.toFixed(6)}, ${parsedExif.gps.longitude.toFixed(6)} (${formatDms(parsedExif.gps.latitude, true)}, ${formatDms(parsedExif.gps.longitude, false)}) • Plus Code: ${encodePlusCode(parsedExif.gps.latitude, parsedExif.gps.longitude)}`)}</td></tr>` : ''}
      ${parsedLocation?.fullAddress ? `<tr><th>Full Street Address</th><td>${escapeHtml(parsedLocation.fullAddress)}</td></tr>` : ''}
      ${includeHash ? `<tr><th>SHA-256 Fingerprint</th><td class="hash-box">${escapeHtml(hash)}</td></tr>` : ''}
      <tr><th>Tool</th><td>BridgeTech ForensicLens (v1.0.0)</td></tr>
    </table>
  </div>

  <div class="section">
    <div class="section-title">2. Forensic Verdict</div>
    <p><strong>Composite Manipulation Risk Score:</strong> ${escapeHtml(document.getElementById('verdictScore').textContent)}</p>
    <p><strong>Error Level Analysis:</strong> ${escapeHtml(document.getElementById('signalEla').textContent)}</p>
    ${includeAi ? `<p><strong>AI / Synthetic Signal:</strong> ${escapeHtml(document.getElementById('signalAi').textContent)}</p>` : ''}
    <p><strong>Software Signature:</strong> ${escapeHtml(document.getElementById('signalSoftware').textContent)}</p>
  </div>

  ${snapshotDataUrl ? `<div class="section"><div class="section-title">3. Active Visualization (${escapeHtml(currentFilter)})</div><img class="snapshot" src="${snapshotDataUrl}" alt="Forensic snapshot"></div>` : ''}

  ${metadataRows ? `<div class="section"><div class="section-title">4. Extracted EXIF, PNG &amp; File Metadata</div><table>${metadataRows}</table></div>` : ''}

  <div class="section" style="margin-top: 36px; font-size: 11px; color: #64748b; text-align: center;">
    Generated locally by BridgeTech IT Services • https://www.itservicesfreetown.com/digital-tools
  </div>
</body>
</html>`;

  const blob = new Blob([reportHtml], { type: 'text/html' });
  const reportUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = reportUrl;
  a.download = `BridgeTech-Forensic-Dossier-${Date.now()}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(reportUrl), 5000);
  showStatus('Forensic Audit Dossier downloaded!', 'success');
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
