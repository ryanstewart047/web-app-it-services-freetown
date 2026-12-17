'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  analyzePixelForensics,
  aspectRatio,
  computeLocalizedELA,
  detectAiAndSoftware,
  detectSignature,
  encodePlusCode,
  evaluateAuthenticity,
  EXIF_SCAN_LIMIT,
  fileExtension,
  formatBytes,
  formatCompassHeading,
  formatDms,
  formatGpsTimestamp,
  HASH_SIZE_LIMIT,
  inferSource,
  parseJpegExif,
  parsePngChunks,
  parseWebpExif,
  parseXmpGpsFromText,
  resolveLocation,
  type ExifSummary,
  type ImageInfo,
  type InspectionResult,
  type MetadataRow,
  type MetadataTone,
  type SignalCheckItem,
} from '@/lib/image-forensics';

const TONE_CLASS: Record<MetadataTone, string> = {
  slate: 'text-slate-900',
  blue: 'text-blue-700',
  emerald: 'text-emerald-700',
  amber: 'text-amber-800',
  purple: 'text-purple-700',
  red: 'text-red-700',
};

const SIGNAL_BADGE: Record<
  SignalCheckItem['status'],
  { box: string; badge: string; icon: string; label: string }
> = {
  pass: {
    box: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    icon: 'fa-circle-check text-emerald-700',
    label: 'Verified',
  },
  caution: {
    box: 'bg-amber-50 border-amber-200 text-amber-950',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    icon: 'fa-triangle-exclamation text-amber-700',
    label: 'Caution',
  },
  alert: {
    box: 'bg-red-50 border-red-200 text-red-950',
    badge: 'bg-red-100 text-red-800 border-red-300',
    icon: 'fa-shield-exclamation text-red-700',
    label: 'Flagged',
  },
  info: {
    box: 'bg-blue-50 border-blue-200 text-blue-950',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: 'fa-circle-info text-blue-700',
    label: 'Note',
  },
};

function formatExposure(seconds?: number): string | undefined {
  if (!seconds) return undefined;
  if (seconds < 1) return `1/${Math.round(1 / seconds)} sec`;
  return `${seconds.toFixed(2)} sec`;
}

async function readImageInfo(file: File): Promise<ImageInfo | undefined> {
  if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp|gif|bmp|avif)$/i.test(file.name)) {
    return undefined;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Browser could not decode the image preview.'));
      image.src = objectUrl;
    });

    const width = img.naturalWidth || 0;
    const height = img.naturalHeight || 0;
    return {
      width,
      height,
      megapixels: width && height ? ((width * height) / 1000000).toFixed(2) : 'Unknown',
      aspectRatio: aspectRatio(width, height),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function computeSha256(file: File): Promise<string | undefined> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return undefined;
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function sanitizeImage(file: File): Promise<{ cleanUrl: string; cleanFileName: string }> {
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not sanitize image'));
      i.src = imgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 800;
    canvas.height = img.naturalHeight || 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.drawImage(img, 0, 0);

    const cleanDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const dotIndex = file.name.lastIndexOf('.');
    const baseName = dotIndex > 0 ? file.name.substring(0, dotIndex) : file.name || 'photo';

    return {
      cleanUrl: cleanDataUrl,
      cleanFileName: `${baseName}_sanitized_clean.jpg`,
    };
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

function deriveReportId(file: File, sha256?: string): string {
  if (sha256 && sha256.length >= 8) {
    return `EVD-${sha256.slice(0, 8).toUpperCase()}`;
  }
  const seed = Math.abs((file.size * 31 + file.lastModified) % 900000) + 100000;
  return `EVD-${seed}`;
}

function detailRows(result: InspectionResult): MetadataRow[] {
  return [
    { label: 'Filename', value: result.name, tone: 'slate' },
    { label: 'Extension', value: result.extension, tone: 'blue' },
    { label: 'Browser MIME type', value: result.type, tone: 'blue' },
    { label: 'Detected signature', value: result.signature, tone: 'amber' },
    {
      label: 'Size',
      value: `${result.size.toLocaleString()} bytes (${formatBytes(result.size)})`,
      tone: 'emerald',
    },
    { label: 'Last modified', value: result.lastModified, tone: 'purple' },
    ...(result.sha256 ? [{ label: 'SHA-256 fingerprint', value: result.sha256, tone: 'slate' as const }] : []),
    ...(result.hashNote ? [{ label: 'Fingerprint note', value: result.hashNote, tone: 'amber' as const }] : []),
  ];
}

function cameraRows(exif?: ExifSummary): MetadataRow[] {
  if (!exif) return [];
  return [
    { label: 'Device make', value: exif.make || 'Not embedded', tone: 'blue' },
    { label: 'Device model', value: exif.model || 'Not embedded', tone: 'blue' },
    { label: 'Software / editor', value: exif.software || 'Not embedded', tone: 'purple' },
    { label: 'Lens', value: exif.lensModel || 'Not embedded', tone: 'purple' },
    { label: 'Captured', value: exif.dateTimeOriginal || exif.dateTime || 'Not embedded', tone: 'emerald' },
    { label: 'Digitized', value: exif.dateTimeDigitized || 'Not embedded', tone: 'emerald' },
    {
      label: 'EXIF dimensions',
      value: exif.exifWidth && exif.exifHeight ? `${exif.exifWidth} × ${exif.exifHeight} px` : 'Not embedded',
      tone: 'slate',
    },
    { label: 'Orientation', value: exif.orientation || 'Not embedded', tone: 'amber' },
    { label: 'Exposure', value: formatExposure(exif.exposureTime) || 'Not embedded', tone: 'amber' },
    { label: 'Aperture', value: exif.fNumber ? `f/${exif.fNumber.toFixed(1)}` : 'Not embedded', tone: 'amber' },
    { label: 'ISO speed', value: exif.iso ? String(exif.iso) : 'Not embedded', tone: 'amber' },
    { label: 'Focal length', value: exif.focalLength ? `${exif.focalLength.toFixed(1)} mm` : 'Not embedded', tone: 'amber' },
    { label: '35mm equivalent', value: exif.focalLength35mm ? `${exif.focalLength35mm} mm` : 'Not embedded', tone: 'amber' },
    { label: 'Flash', value: exif.flash || 'Not embedded', tone: 'amber' },
    { label: 'White balance', value: exif.whiteBalance || 'Not embedded', tone: 'amber' },
    { label: 'Metering', value: exif.meteringMode || 'Not embedded', tone: 'amber' },
    { label: 'Exposure program', value: exif.exposureProgram || 'Not embedded', tone: 'amber' },
  ];
}

function imageRows(image?: ImageInfo): MetadataRow[] {
  if (!image) return [];
  return [
    { label: 'Pixel dimensions', value: `${image.width} × ${image.height} px`, tone: 'emerald' },
    { label: 'Megapixels', value: `${image.megapixels} MP`, tone: 'emerald' },
    { label: 'Aspect ratio', value: image.aspectRatio, tone: 'emerald' },
  ];
}

function locationRows(result: InspectionResult): MetadataRow[] {
  const gps = result.exif?.gps;
  if (!gps) return [];

  const latStr = gps.latitude.toFixed(6);
  const lonStr = gps.longitude.toFixed(6);
  const plusCode = result.location?.plusCode || encodePlusCode(gps.latitude, gps.longitude);
  const dms = `${formatDms(gps.latitude, true)}, ${formatDms(gps.longitude, false)}`;
  const gpsClock = formatGpsTimestamp(gps.dateStamp, gps.timeStamp);
  const compass =
    gps.imageDirection !== undefined
      ? formatCompassHeading(gps.imageDirection, gps.imageDirectionRef)
      : undefined;

  const speedUnits: Record<string, string> = { K: 'km/h', M: 'mph', N: 'knots' };
  const speedText =
    gps.speed !== undefined
      ? `${gps.speed.toFixed(1)} ${speedUnits[String(gps.speedRef || 'K').toUpperCase()] || 'km/h'}`
      : undefined;

  return [
    ...(result.location?.landmark ? [{ label: 'Landmark / Spot', value: result.location.landmark, tone: 'blue' as const }] : []),
    ...(result.location?.street || result.location?.road
      ? [{ label: 'Street / Road', value: result.location.street || result.location.road || '', tone: 'blue' as const }]
      : []),
    ...(result.location?.suburb ? [{ label: 'Area / Suburb', value: result.location.suburb, tone: 'blue' as const }] : []),
    ...(result.location?.city ? [{ label: 'City / Town', value: result.location.city, tone: 'blue' as const }] : []),
    ...(result.location?.state ? [{ label: 'State / Region', value: result.location.state, tone: 'blue' as const }] : []),
    ...(result.location?.country
      ? [
          {
            label: 'Country',
            value: [
              `${result.location.country}${result.location.countryCode ? ` (${result.location.countryCode})` : ''}`,
              result.location.postcode,
            ]
              .filter(Boolean)
              .join(' • '),
            tone: 'blue' as const,
          },
        ]
      : []),
    ...(result.location?.displayName ? [{ label: 'Full Address', value: result.location.displayName, tone: 'slate' as const }] : []),
    {
      label: 'Google Maps Pin',
      value: `${latStr}, ${lonStr} (Open in Google Maps ↗)`,
      href: `https://www.google.com/maps?q=${encodeURIComponent(`${latStr},${lonStr}`)}`,
      tone: 'emerald',
    },
    {
      label: 'OpenStreetMap Pin',
      value: `View street map at ${latStr}, ${lonStr} ↗`,
      href: `https://www.openstreetmap.org/?mlat=${encodeURIComponent(latStr)}&mlon=${encodeURIComponent(lonStr)}#map=18/${encodeURIComponent(latStr)}/${encodeURIComponent(lonStr)}`,
      tone: 'emerald',
    },
    { label: 'DMS Coordinates', value: dms, tone: 'slate' },
    ...(plusCode ? [{ label: 'Google Plus Code', value: plusCode, tone: 'purple' as const }] : []),
    ...(gps.accuracyMeters !== undefined
      ? [{ label: 'GPS Accuracy', value: `Within ±${gps.accuracyMeters.toFixed(1)} meters`, tone: 'emerald' as const }]
      : gps.dop !== undefined
        ? [{ label: 'GPS Precision (DOP)', value: gps.dop.toFixed(1), tone: 'emerald' as const }]
        : []),
    ...(gps.altitude !== undefined
      ? [
          {
            label: 'Elevation',
            value: `${Math.abs(gps.altitude).toFixed(1)} m ${gps.altitudeBelowSeaLevel ? 'below sea level' : 'above sea level'}`,
            tone: 'emerald' as const,
          },
        ]
      : []),
    ...(compass ? [{ label: 'Camera Facing', value: compass, tone: 'amber' as const }] : []),
    ...(speedText ? [{ label: 'Movement Speed', value: speedText, tone: 'amber' as const }] : []),
    ...(gpsClock ? [{ label: 'GPS Clock (UTC)', value: gpsClock, tone: 'purple' as const }] : []),
    ...(gps.mapDatum ? [{ label: 'GPS Map Datum', value: gps.mapDatum, tone: 'slate' as const }] : []),
    { label: 'Coordinate Tag Source', value: gps.source, tone: 'slate' },
    ...(result.location?.source
      ? [{ label: 'Place Lookup Source', value: `${result.location.source} — ${result.location.attribution}`, tone: 'purple' as const }]
      : []),
    ...(result.locationError ? [{ label: 'Location Note', value: result.locationError, tone: 'amber' as const }] : []),
  ];
}

function MetadataTable({ rows }: { rows: MetadataRow[] }) {
  if (!rows.length) return null;

  return (
    <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      {rows.map((row, idx) => (
        <div
          key={`${row.label}-${idx}`}
          className="grid grid-cols-1 gap-1 px-3.5 py-2.5 sm:grid-cols-[165px_1fr] sm:gap-3 odd:bg-slate-50/70"
        >
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">{row.label}</div>
          {row.href ? (
            <a
              href={row.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`break-words text-xs font-semibold underline-offset-2 hover:underline ${TONE_CLASS[row.tone || 'slate']}`}
            >
              {row.value}
            </a>
          ) : (
            <div className={`break-words text-xs font-semibold ${TONE_CLASS[row.tone || 'slate']}`}>{row.value}</div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function FileMetadataInspector() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [showElaView, setShowElaView] = useState(false);
  const [showEvidenceReport, setShowEvidenceReport] = useState(false);
  const [sanitizedUrl, setSanitizedUrl] = useState<string | null>(null);
  const [sanitizedFileName, setSanitizedFileName] = useState<string>('');
  const [copiedCoords, setCopiedCoords] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const inspectionSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!showEvidenceReport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowEvidenceReport(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showEvidenceReport]);

  const inspectFile = async (selectedFile: File) => {
    const seq = ++inspectionSeqRef.current;
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setFile(selectedFile);
    setResult(null);
    setBusy(true);
    setSanitizedUrl(null);
    setCopiedCoords(false);
    setShowElaView(false);
    setShowEvidenceReport(false);
    setStatus('Analyzing file signature & binary container headers...');

    try {
      const previewUrl = selectedFile.type.startsWith('image/') ? URL.createObjectURL(selectedFile) : undefined;
      if (previewUrl) previewUrlRef.current = previewUrl;

      const scanSlice = selectedFile.slice(0, Math.min(selectedFile.size, EXIF_SCAN_LIMIT));
      const scanBuffer = await scanSlice.arrayBuffer();
      const bytes = new Uint8Array(scanBuffer);
      const signature = detectSignature(bytes.slice(0, 256), selectedFile);
      const category = selectedFile.type.split('/')[0] || (signature.includes('image') ? 'image' : 'file');
      const rawHeaderText = new TextDecoder('latin1').decode(bytes.slice(0, Math.min(bytes.length, 350000)));

      setStatus('Reading EXIF, PNG/WebP chunks, XMP metadata, and GPS coordinates...');
      const pngParsed = parsePngChunks(scanBuffer);
      const jpegOrWebpExif = parseJpegExif(scanBuffer) || parseWebpExif(scanBuffer);
      let exif: ExifSummary | null = jpegOrWebpExif || pngParsed.exif;

      const xmpGps = !exif?.gps ? parseXmpGpsFromText(rawHeaderText) : undefined;
      if (xmpGps) {
        if (exif) {
          exif = { ...exif, gps: xmpGps };
        } else {
          exif = {
            gps: xmpGps,
            rawTags: [
              { label: 'GPSLatitude', value: xmpGps.latitude.toFixed(6), tone: 'emerald' },
              { label: 'GPSLongitude', value: xmpGps.longitude.toFixed(6), tone: 'emerald' },
            ],
          };
        }
      }

      const [image, hash] = await Promise.all([
        readImageInfo(selectedFile).catch(() => undefined),
        selectedFile.size <= HASH_SIZE_LIMIT ? computeSha256(selectedFile).catch(() => undefined) : Promise.resolve(undefined),
      ]);

      setStatus('Running localized 8×8 ELA, sensor noise, and AI signature analysis...');
      const [ela, pixelForensics] = await Promise.all([
        computeLocalizedELA(selectedFile).catch(() => undefined),
        analyzePixelForensics(selectedFile).catch(() => undefined),
      ]);

      const aiDetect = detectAiAndSoftware(selectedFile, exif, pngParsed.textTags, rawHeaderText);
      const authenticity = evaluateAuthenticity({
        file: selectedFile,
        exif,
        image,
        ela,
        aiDetect,
        pixelForensics,
        pngTags: pngParsed.textTags,
      });

      const warnings: string[] = [];
      if (selectedFile.type.startsWith('image/') && !exif?.rawTags.length && !Object.keys(pngParsed.textTags).length) {
        warnings.push(
          'No embedded EXIF metadata was found. Social apps (WhatsApp, Facebook, Instagram) and screenshots strip camera/GPS headers.'
        );
      }
      if (exif?.rawTags.length && !exif.gps) {
        warnings.push('Camera EXIF metadata was found, but GPS location coordinates were not saved in this photo.');
      }

      const initialResult: InspectionResult = {
        name: selectedFile.name,
        extension: fileExtension(selectedFile.name),
        type: selectedFile.type || 'Unknown',
        category,
        size: selectedFile.size,
        lastModified: new Date(selectedFile.lastModified).toLocaleString(),
        signature,
        sha256: hash,
        hashNote:
          selectedFile.size > HASH_SIZE_LIMIT
            ? `Skipped because the file is larger than ${formatBytes(HASH_SIZE_LIMIT)}.`
            : undefined,
        reportId: deriveReportId(selectedFile, hash),
        image,
        previewUrl,
        exif: exif || undefined,
        pngTags: pngParsed.textTags,
        source: inferSource(selectedFile, exif, pngParsed.textTags, image),
        warnings,
        authenticity,
      };

      if (seq !== inspectionSeqRef.current) return;
      setResult(initialResult);

      if (exif?.gps) {
        setStatus('GPS found. Looking up street address, city, and Plus Code...');
        const location = await resolveLocation(exif.gps);
        if (seq !== inspectionSeqRef.current) return;
        setResult((prev) => (prev ? { ...prev, location } : initialResult));
      }

      setStatus('Forensic inspection complete.');
    } catch (error: unknown) {
      if (seq !== inspectionSeqRef.current) return;
      const message = error instanceof Error ? error.message : 'Could not inspect this file.';
      console.error('File metadata inspection error:', error);
      setStatus(message);
    } finally {
      if (seq === inspectionSeqRef.current) {
        setBusy(false);
      }
    }
  };

  const handleReset = () => {
    inspectionSeqRef.current += 1;
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setFile(null);
    setResult(null);
    setStatus('');
    setSanitizedUrl(null);
    setCopiedCoords(false);
    setShowElaView(false);
    setShowEvidenceReport(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSanitize = async () => {
    if (!file) return;
    try {
      const res = await sanitizeImage(file);
      setSanitizedUrl(res.cleanUrl);
      setSanitizedFileName(res.cleanFileName);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sanitization error';
      setStatus(`Could not sanitize image: ${message}`);
    }
  };

  const handleCopyGps = async () => {
    const gps = result?.exif?.gps;
    if (!gps) return;
    const text = `${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      setStatus(`GPS Coordinates: ${text}`);
    }
  };

  const hasLocation = !!result?.exif?.gps;
  const sourceTone =
    result?.source.confidence === 'High'
      ? 'text-emerald-700'
      : result?.source.confidence === 'Medium'
        ? 'text-amber-800'
        : 'text-slate-700';

  const primaryLocationHeadline =
    result?.location?.landmark ||
    result?.location?.street ||
    result?.location?.city ||
    result?.location?.country ||
    (hasLocation ? 'GPS Coordinates Found' : 'No GPS found');

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 space-y-5 text-slate-900 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <i className="fas fa-shield-halved text-emerald-700" aria-hidden="true" />
            <span>AI Forensic &amp; Deep Image Metadata Inspector</span>
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Localized 8×8 ELA, Sensor Noise &amp; AI Check, Precise GPS Lookup, EXIF Privacy Sanitizer &amp; Evidence Report
          </p>
        </div>
        <div className="flex items-center gap-2">
          {file && (
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-bold transition-colors"
            >
              <i className="fas fa-rotate-left mr-1.5" aria-hidden="true" />
              New Scan
            </button>
          )}
          <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-full text-[11px] font-bold flex items-center gap-1">
            <i className="fas fa-lock text-[9px]" aria-hidden="true" /> On-Device Analysis
          </span>
        </div>
      </div>

      {/* Privacy Guarantee Banner */}
      <div className="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
        <div className="w-8 h-8 flex-shrink-0 bg-emerald-100 border border-emerald-200 rounded-lg flex items-center justify-center text-emerald-700 text-sm">
          <i className="fas fa-shield-check" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-slate-900 leading-tight">100% Free &amp; Private On-Device Forensics</p>
          <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
            Your files stay inside your browser for pixel, EXIF, and SHA-256 inspection. Only saved photo GPS numbers (when present) are resolved to street/city names.
          </p>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="relative">
        <input
          ref={fileInputRef}
          type="file"
          aria-label="Upload photo or file for forensic inspection"
          onChange={(event) => event.target.files?.[0] && inspectFile(event.target.files[0])}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div className="border-2 border-dashed border-slate-300 hover:border-emerald-600 bg-slate-50 p-6 rounded-2xl text-center transition-colors">
          <i
            className={`fas ${
              busy ? 'fa-circle-notch fa-spin text-emerald-700' : 'fa-magnifying-glass-location text-blue-700'
            } text-3xl mb-2 block`}
            aria-hidden="true"
          />
          <p className="text-xs font-bold text-slate-900">
            {file ? `Selected: ${file.name} (Click or drop another file to replace)` : 'Upload a photo or document for deep forensic verification'}
          </p>
          <p className="mt-1 text-[11px] text-slate-600">
            Supports JPG, PNG, WebP, HEIC, PDF, DOCX, ZIP (EXIF, XMP, Localized 8×8 ELA, Sensor Noise, SHA-256)
          </p>
        </div>
      </div>

      {/* Status Bar */}
      {status && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-900 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <i
              className={`fas ${busy ? 'fa-spinner fa-spin text-blue-700' : 'fa-circle-check text-emerald-700'}`}
              aria-hidden="true"
            />
            <span>{status}</span>
          </div>
          {result?.authenticity && (
            <span className="font-mono text-[11px] font-bold text-slate-700">
              Edit Risk: {result.authenticity.riskScore}/100 • AI Likelihood: {result.authenticity.aiScore}/100
            </span>
          )}
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Authenticity & Forensic Summary Banner */}
          {result.authenticity && (
            <div
              className={`p-4 sm:p-5 rounded-2xl border shadow-xs space-y-4 ${
                result.authenticity.tone === 'emerald'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : result.authenticity.tone === 'amber'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-red-50 border-red-200 text-red-950'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-lg shrink-0 border ${
                      result.authenticity.tone === 'emerald'
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                        : result.authenticity.tone === 'amber'
                          ? 'bg-amber-100 border-amber-300 text-amber-800'
                          : 'bg-red-100 border-red-300 text-red-800'
                    }`}
                  >
                    <i
                      className={`fas ${
                        result.authenticity.tone === 'emerald'
                          ? 'fa-shield-check'
                          : 'fa-triangle-exclamation'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        Forensic Verdict
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-white border border-slate-300 text-slate-800">
                        Edit Risk: {result.authenticity.riskScore}/100
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-white border border-slate-300 text-slate-800">
                        AI Signal: {result.authenticity.aiScore}/100
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-300 text-slate-800">
                        Confidence: {result.authenticity.confidence}
                      </span>
                    </div>
                    <h4 className="text-base font-black text-slate-900 mt-1">{result.authenticity.verdict}</h4>
                    <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">{result.authenticity.summaryNote}</p>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowEvidenceReport(true)}
                    className="py-2 px-3 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <i className="fas fa-file-pdf" aria-hidden="true" />
                    <span>Evidence Report</span>
                  </button>

                  {file?.type.startsWith('image/') && (
                    <button
                      type="button"
                      onClick={handleSanitize}
                      className="py-2 px-3 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <i className="fas fa-broom" aria-hidden="true" />
                      <span>Sanitize EXIF</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 4-Signal Forensic Verification Matrix */}
              {result.authenticity.checks.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80">
                  {result.authenticity.checks.map((check) => {
                    const style = SIGNAL_BADGE[check.status];
                    return (
                      <div key={check.name} className={`rounded-xl border p-2.5 bg-white ${style.box}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                            <i className={`fas ${style.icon}`} aria-hidden="true" />
                            <span>{check.name}</span>
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${style.badge}`}>
                            {style.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 mt-1 leading-snug">{check.summary}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Honest Scope & Limitations */}
              <div className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2.5 text-[11px] text-slate-700 space-y-1">
                <p className="font-bold text-slate-900">Honest Forensic Scope &amp; Limitations:</p>
                {result.authenticity.limitations.map((item, idx) => (
                  <p key={idx}>• {item}</p>
                ))}
              </div>
            </div>
          )}

          {/* Sanitized Image Download Card */}
          {sanitizedUrl && (
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <i className="fas fa-circle-check text-emerald-700 text-xl" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Metadata Sanitized &amp; GPS Stripped</p>
                  <p className="text-[11px] text-slate-700">
                    {sanitizedFileName} — Safe for social media &amp; online sharing
                  </p>
                </div>
              </div>
              <a
                href={sanitizedUrl}
                download={sanitizedFileName}
                className="py-2 px-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs shrink-0 w-fit"
              >
                <i className="fas fa-download" aria-hidden="true" /> Download Cleaned
              </a>
            </div>
          )}

          {/* ELA (ERROR LEVEL ANALYSIS) HEATMAP SECTION */}
          {result.authenticity?.ela && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <i className="fas fa-microscope text-purple-700 text-sm" aria-hidden="true" />
                  <span className="text-xs font-bold text-slate-900">
                    Localized 8×8 Error Level Analysis (ELA) Heatmap
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowElaView(!showElaView)}
                  className="py-1.5 px-3 bg-white hover:bg-slate-100 text-purple-800 border border-purple-200 rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  <i className={`fas ${showElaView ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
                  <span>{showElaView ? 'Hide Heatmap' : 'Show ELA Heatmap'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5">
                  <span className="text-slate-600 block">Median Baseline</span>
                  <span className="font-bold text-slate-900">{result.authenticity.ela.baselineError}</span>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5">
                  <span className="text-slate-600 block">95th Percentile</span>
                  <span className="font-bold text-slate-900">{result.authenticity.ela.p95Error}</span>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5">
                  <span className="text-slate-600 block">Splice Spike Ratio</span>
                  <span className="font-bold text-slate-900">{result.authenticity.ela.spikeRatio}×</span>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5">
                  <span className="text-slate-600 block">Hotspot Blocks</span>
                  <span className="font-bold text-slate-900">{result.authenticity.ela.hotspotPercent}%</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-700 leading-relaxed">
                ELA measures 8×8 compression differences across the photo. Isolated bright patches on a darker uniform background suggest edited, pasted, or resaved areas.
              </p>

              {showElaView && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <span className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Original Image
                    </span>
                    {result.previewUrl && (
                      <img
                        src={result.previewUrl}
                        alt="Original preview"
                        className="w-full max-h-60 object-contain rounded-xl bg-slate-950 border border-slate-300"
                      />
                    )}
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold text-purple-800 uppercase tracking-wider mb-1.5">
                      ELA Compression Heatmap
                    </span>
                    <img
                      src={result.authenticity.ela.elaUrl}
                      alt="ELA compression heatmap"
                      className="w-full max-h-60 object-contain rounded-xl bg-slate-950 border border-purple-300"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Key Metric Overview Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">Detected Source</p>
              <p className={`mt-1 text-sm font-black ${sourceTone}`}>{result.source.label}</p>
              <p className="mt-1 text-[11px] text-slate-600">{result.source.confidence} confidence</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">Location Taken</p>
              <p className={`mt-1 text-sm font-black ${hasLocation ? 'text-emerald-700' : 'text-slate-700'}`}>
                {primaryLocationHeadline}
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                {result.location?.country || (hasLocation ? 'From embedded EXIF/XMP GPS' : 'No GPS embedded in file')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">Integrity Fingerprint</p>
              <p className="mt-1 text-sm font-black text-purple-700">
                {result.sha256 ? 'SHA-256 Certified' : 'Signature Only'}
              </p>
              <p className="mt-1 text-[11px] text-slate-600">{result.signature}</p>
            </div>
          </div>

          {result.source.evidence && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              <span className="font-bold text-slate-900">Source evidence: </span>
              {result.source.evidence}
            </div>
          )}

          {result.warnings.map((warning) => (
            <div
              key={warning}
              className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 flex items-start gap-2"
            >
              <i className="fas fa-triangle-exclamation mt-0.5 text-amber-700" aria-hidden="true" />
              <span>{warning}</span>
            </div>
          ))}

          {/* Tables Section */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <h4 className="mb-2 text-xs font-black uppercase tracking-wide text-slate-800">File Details</h4>
              <MetadataTable rows={detailRows(result)} />
            </div>

            <div>
              <h4 className="mb-2 text-xs font-black uppercase tracking-wide text-slate-800">Image Details</h4>
              <MetadataTable rows={imageRows(result.image)} />
              {!result.image && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                  No browser-readable image dimensions found for this file type.
                </div>
              )}
            </div>
          </div>

          {result.exif && (
            <div>
              <h4 className="mb-2 text-xs font-black uppercase tracking-wide text-slate-800">
                Camera &amp; Capture Details
              </h4>
              <MetadataTable rows={cameraRows(result.exif)} />
            </div>
          )}

          {(result.exif?.gps || result.locationError) && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-black uppercase tracking-wide text-slate-800">GPS &amp; Precise Location</h4>
                {result.exif?.gps && (
                  <button
                    type="button"
                    onClick={handleCopyGps}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition-colors"
                  >
                    <i className="fas fa-copy mr-1" aria-hidden="true" />
                    {copiedCoords ? 'Copied Coordinates!' : 'Copy Coordinates'}
                  </button>
                )}
              </div>
              <MetadataTable rows={locationRows(result)} />
            </div>
          )}

          {Object.keys(result.pngTags).length > 0 && (
            <details className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <summary className="cursor-pointer text-xs font-bold text-slate-900">
                PNG Text &amp; Generator Chunks ({Object.keys(result.pngTags).length})
              </summary>
              <div className="mt-3">
                <MetadataTable
                  rows={Object.entries(result.pngTags).map(([label, value]) => ({
                    label,
                    value,
                    tone: 'slate',
                  }))}
                />
              </div>
            </details>
          )}

          {result.exif?.rawTags.length ? (
            <details className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <summary className="cursor-pointer text-xs font-bold text-slate-900">
                Raw EXIF Evidence ({result.exif.rawTags.length} tag{result.exif.rawTags.length === 1 ? '' : 's'})
              </summary>
              <div className="mt-3">
                <MetadataTable rows={result.exif.rawTags} />
              </div>
            </details>
          ) : null}
        </div>
      )}

      {/* Printable Digital Forensic Evidence Report Modal */}
      {showEvidenceReport && result && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forensic-report-title"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white text-slate-900 border border-slate-300 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 print:max-h-none print:p-0 print:border-none print:shadow-none">
            {/* Modal Control Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <span className="px-3 py-1 bg-purple-50 border border-purple-200 text-purple-800 rounded-full text-xs font-bold flex items-center gap-1.5">
                <i className="fas fa-file-contract" aria-hidden="true" /> Forensic Audit Report
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-2 px-4 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <i className="fas fa-print" aria-hidden="true" /> Print / Save PDF
                </button>
                <button
                  type="button"
                  aria-label="Close forensic report"
                  onClick={() => setShowEvidenceReport(false)}
                  className="w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-full flex items-center justify-center transition-colors border border-slate-200"
                >
                  <i className="fas fa-xmark text-base" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Report Header */}
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4 gap-3">
                <div>
                  <h2 id="forensic-report-title" className="text-xl font-black text-slate-900 flex items-center gap-2">
                    <i className="fas fa-shield-halved text-purple-700" aria-hidden="true" />
                    <span>DIGITAL FORENSIC EVIDENCE REPORT</span>
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Cryptographic File Integrity, Pixel Forensics &amp; EXIF Metadata Audit
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-mono font-bold text-slate-500 block">REPORT ID</span>
                  <span className="text-xs font-mono font-bold text-purple-800">{result.reportId}</span>
                </div>
              </div>

              {/* Target Summary */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-600 uppercase">Target Filename</span>
                  <p className="font-bold text-slate-900 break-words">{result.name}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-600 uppercase">File Size &amp; Signature</span>
                  <p className="font-bold text-slate-900">
                    {formatBytes(result.size)} • {result.signature}
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] font-bold text-purple-800 uppercase">SHA-256 Hash Fingerprint</span>
                  <p className="font-mono text-[11px] text-slate-900 break-all bg-white p-2.5 rounded-xl border border-slate-200 mt-1">
                    {result.sha256 || 'N/A (File exceeds hash size cap)'}
                  </p>
                </div>
              </div>

              {/* Verdict Summary */}
              {result.authenticity && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Authenticity Assessment
                    </span>
                    <span className="text-xs font-black text-slate-900">
                      {result.authenticity.verdict} (Edit Risk {result.authenticity.riskScore}/100 • AI Signal{' '}
                      {result.authenticity.aiScore}/100 • {result.authenticity.confidence} Confidence)
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {result.authenticity.reasons.map((r, i) => (
                      <p key={i} className="text-xs text-slate-800 flex items-start gap-2">
                        <i className="fas fa-check-circle text-purple-700 mt-0.5 text-[11px]" aria-hidden="true" />
                        <span>{r}</span>
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Camera & GPS Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase">Camera Hardware Specs</h4>
                  <div className="text-xs space-y-1 text-slate-800">
                    <p>
                      <span className="font-semibold text-slate-600">Make:</span> {result.exif?.make || 'Not embedded'}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-600">Model:</span>{' '}
                      {result.exif?.model || 'Not embedded'}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-600">Software:</span>{' '}
                      {result.exif?.software || 'Not embedded'}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-600">Captured:</span>{' '}
                      {result.exif?.dateTimeOriginal || 'Not embedded'}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase">GPS Location Evidence</h4>
                  <div className="text-xs space-y-1 text-slate-800">
                    <p>
                      <span className="font-semibold text-slate-600">Coordinates:</span>{' '}
                      {result.exif?.gps
                        ? `${result.exif.gps.latitude.toFixed(6)}, ${result.exif.gps.longitude.toFixed(6)}`
                        : 'No GPS'}
                    </p>
                    {result.exif?.gps && (
                      <p>
                        <span className="font-semibold text-slate-600">Plus Code:</span>{' '}
                        {result.location?.plusCode ||
                          encodePlusCode(result.exif.gps.latitude, result.exif.gps.longitude)}
                      </p>
                    )}
                    <p>
                      <span className="font-semibold text-slate-600">Place / Address:</span>{' '}
                      {result.location?.displayName || 'Not resolved'}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-600">Location Source:</span>{' '}
                      {result.location?.source || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-slate-200 text-center text-[11px] text-slate-600 space-y-1">
                <p>Generated locally by BridgeTech AI Digital Forensic Inspector on {new Date().toLocaleString()}</p>
                <p>
                  Client-side SHA-256 verification, 8×8 localized Error Level Analysis, and sensor micro-noise heuristics.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
