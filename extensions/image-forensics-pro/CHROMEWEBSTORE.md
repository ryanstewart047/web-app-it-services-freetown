# Chrome Web Store & Edge Add-ons Submission Guide

## 1. Store Listing Metadata

- **Extension Name**: BridgeTech Image Forensics & AI Detector
- **Short Name**: ForensicLens
- **Version**: 1.0.0
- **Category**: Productivity (or Developer Tools)
- **Primary Language**: English (United States)
- **Website**: https://www.itservicesfreetown.com/digital-tools#metadata-inspector
- **Support URL**: https://www.itservicesfreetown.com/contact
- **Visibility**: Public
- **Distribution / Regions**: All regions (worldwide)

---

## 2. Store Descriptions

### Single Purpose Statement (For Chrome Review Dashboard)
Analyzes web and local images directly in the browser side panel using Error Level Analysis, metadata inspection, color channel filtering, and synthetic artifact checks.

### Short Description (120 chars — within 132 char limit)
Analyze web and local images with Error Level Analysis (ELA), AI artifact detection, EXIF metadata, and SHA-256 hashing.

### Detailed Description
BridgeTech Image Forensics & AI Detector helps journalists, researchers, cybersecurity analysts, and everyday users verify suspicious images directly inside their browser side panel. All features are currently 100% free with no account, subscription, or external upload required.

KEY FEATURES
• Error Level Analysis (ELA) — Re-compresses JPEG blocks and maps localized compression differences to reveal splices, cloned patches, or pasted text.
• AI & Synthetic Image Detector — Measures diffusion texture uniformity, periodic upsampling patterns, color channel misalignment, sensor noise consistency, and embedded C2PA / XMP / PNG AI generator tags.
• Camera, PNG & XMP Metadata Reader — Extracts camera make, model, lens details, capture date, exposure settings, editing software signatures, and embedded GPS coordinates.
• Color Channels & Edge Filters — Isolate Red, Green, Blue, Luminance, Solarise, Sobel Edge Pass, and Laplacian Noise Residual views.
• Cryptographic SHA-256 Hash & Audit Report — Compute the image's SHA-256 fingerprint and download a printable HTML forensic dossier.
• Instant Context-Menu & Page Scanning — Right-click any image on the web to inspect it, or scan all images on the active webpage from the side panel.

HOW TO USE
1. Click the toolbar icon to open the side panel, or right-click any photo on a webpage and choose "Inspect Image with ForensicLens".
2. Review the automatic Verdict, ELA heatmap, AI probability score, and extracted metadata tabs.
3. Export a downloadable forensic audit report whenever needed.

PRIVACY
All image analysis runs 100% locally inside your browser. No images, browsing history, or personal data are collected or transmitted to external servers.

SUPPORT
Questions or bug reports? Visit https://www.itservicesfreetown.com/contact.

Version 1.0.0 — Initial public release with full free access to ELA, deterministic AI & C2PA detection, PNG/WebP/JPEG metadata parsing, page image scanning, and HTML dossier export.

---

## 3. Permissions Justifications (Copy into CWS Privacy Tab)

| Permission | Plain-English Reason for Chrome Web Store Reviewers |
|---|---|
| `sidePanel` | Opens the image forensics workspace in Chrome's side panel alongside the webpage the user is viewing. |
| `contextMenus` | Adds "Inspect Image with ForensicLens" when right-clicking an image and "Scan Page Images with ForensicLens" when right-clicking a webpage. |
| `storage` | Temporarily passes the selected image URL or scanned page image list between the background handler and the side panel via session storage. |
| `activeTab` | Grants temporary access to the active tab when the user right-clicks a page or image to inspect it. |
| `scripting` | Extracts visible image URLs from the active webpage only when the user clicks "Scan Page Images" or "Scan Open Tab Images". |
| `host_permissions: https://*/*, http://*/*` | Allows fetching raw image bytes directly inside the side panel for pixel-level ELA and binary EXIF/XMP/SHA-256 inspection on websites whose image hosts do not send cross-origin headers. |

---

## 4. Privacy Practices & Data Use Disclosures

- **Privacy Policy URL**: `https://www.itservicesfreetown.com/privacy`
- **Remote Code**: No, this extension is NOT using remote code (all JavaScript executes locally from the extension package).
- **Collect personal or user data?**: No.
- **Sell or transfer data to third parties?**: No.
- **Use data for purposes unrelated to core functionality?**: No.

---

## 5. Required Store Graphics & Packaging Checklist

- **Store Icon**: `icons/icon-128.png` (128×128 PNG)
- **Screenshots**: Capture 1–5 screenshots at **1280×800** or **640×400** showing the Verdict, ELA heatmap, EXIF table, and AI Scan tabs in action.
- **Small Promo Tile** (recommended): 440×280 PNG/JPEG.
- **Package ZIP command** (run inside `extensions/image-forensics-pro`, excluding `CHROMEWEBSTORE.md` & `.DS_Store`):
  ```bash
  zip -r ../../forensic-lens-v1.0.0.zip manifest.json service-worker.js icons sidepanel -x "*.DS_Store"
  ```
