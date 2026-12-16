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

## 2. Store Descriptions (Plain, Short & Simple English)

### Single Purpose Statement (For Chrome Review Dashboard)
Checks photos from websites or your device in the browser side panel to spot edits, AI images, and hidden camera details.

### Short Description (86 chars — within 132 char limit)
Check if a photo was edited or made by AI, view hidden camera info, and save a free report.

### Detailed Description
BridgeTech Image Forensics & AI Detector helps anyone check whether a photo is real, edited, or made by AI right inside Chrome's side panel. Every tool is 100% free with no account, payment, or server upload needed.

WHAT YOU CAN DO
• Spot Photo Edits (ELA) — Highlights parts of a picture that look pasted, altered, or resaved differently.
• Check for AI Photos — Looks for smooth synthetic textures, repeated pixel patterns, and hidden AI tags from AI image tools.
• Read Camera & Photo Info — Shows the camera brand, model, date taken, editing app name, and exact street, city, or map pin when GPS data is inside the photo.
• View Color & Edge Layers — Switch between color channels, edges, and grain views to check shadows and cut-out areas.
• Save a Free Report — Download a clean report containing the photo scan, details, and unique file fingerprint.
• Inspect Any Web Photo Fast — Right-click any picture online or scan all photos on the current page to test them in one click.

HOW TO USE
1. Click the extension icon, or right-click any picture online and choose "Inspect Image with ForensicLens".
2. See the quick risk score, edit check, AI check, and camera details.
3. Click "Upload New Photo" anytime to check another picture.

PRIVACY
Everything runs privately inside your own browser. Photos are never uploaded to external servers. Only when a photo has saved GPS numbers inside it does the extension look up the street and city name from OpenStreetMap Nominatim or BigDataCloud. Your own device location and browsing activity are never collected or sold.

SUPPORT
Questions or feedback? Contact us at https://www.itservicesfreetown.com/contact.

Version 1.0.0 — Free public release with instant photo checking, AI scan, camera info viewer, page photo scanner, and free report download.

---

## 3. Permissions Justifications (Copy into CWS Privacy Tab)

| Permission | Plain-English Reason for Chrome Web Store Reviewers |
|---|---|
| `sidePanel` | Opens the photo checker workspace in Chrome's side panel next to the page the user is viewing. |
| `contextMenus` | Adds "Inspect Image with ForensicLens" when right-clicking a photo and "Scan Page Images with ForensicLens" on a webpage. |
| `storage` | Temporarily passes the picked photo link or scanned page photo list from the right-click menu into the side panel. |
| `activeTab` | Lets the extension read the active page when the user clicks a right-click menu item or page scan button. |
| `scripting` | Finds visible photo links on the open webpage only when the user clicks "Scan Page Images" or "Scan Page Photos". |
| `host_permissions: https://*/*, http://*/*` | Lets the side panel download raw image bytes directly from websites that block cross-site canvas access so edit checks and camera tag reading still work, and look up a photo's street address when GPS coordinates are inside the image. |

---

## 4. Privacy Practices & Data Use Disclosures

- **Privacy Policy URL**: `https://www.itservicesfreetown.com/privacy`
- **Remote Code**: No, this extension is NOT using remote code.
- **Collect personal or user data?**: No. Only the photo's embedded GPS coordinates (when present) are sent to OpenStreetMap Nominatim / BigDataCloud to display a street address; your own location, photos, and browsing history are never collected.
- **Sell or transfer data to third parties?**: No.
- **Use data for purposes unrelated to core functionality?**: No.

---

## 5. Required Store Graphics & Packaging Checklist

- **Store Icon**: `icons/icon-128.png` (128×128 PNG)
- **Screenshots**: Upload 1–5 screenshots sized **1280×800** or **640×400** showing the Verdict, Edit Check (ELA), AI Checker, and Camera Info tabs.
- **Small Promo Tile** (recommended): 440×280 PNG/JPEG.
- **Package ZIP command** (run inside `extensions/image-forensics-pro`, excluding `CHROMEWEBSTORE.md` & `.DS_Store`):
  ```bash
  zip -r ../../forensic-lens-v1.0.0.zip manifest.json service-worker.js icons sidepanel -x "*.DS_Store"
  ```
