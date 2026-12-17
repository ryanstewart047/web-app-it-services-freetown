export type MetadataTone = 'slate' | 'blue' | 'emerald' | 'amber' | 'purple' | 'red';

export type MetadataRow = {
  label: string;
  value: string;
  href?: string;
  tone?: MetadataTone;
};

export type GpsCoordinates = {
  latitude: number;
  longitude: number;
  altitude?: number;
  altitudeBelowSeaLevel?: boolean;
  accuracyMeters?: number;
  dop?: number;
  mapDatum?: string;
  imageDirection?: number;
  imageDirectionRef?: string;
  speed?: number;
  speedRef?: string;
  dateStamp?: string;
  timeStamp?: number[];
  source: string;
};

export type ReverseLocation = {
  displayName: string;
  landmark?: string;
  street?: string;
  city?: string;
  state?: string;
  county?: string;
  suburb?: string;
  road?: string;
  postcode?: string;
  country?: string;
  countryCode?: string;
  plusCode?: string;
  source: string;
  attribution: string;
};

export type ExifSummary = {
  make?: string;
  model?: string;
  software?: string;
  lensModel?: string;
  orientation?: string;
  dateTime?: string;
  dateTimeOriginal?: string;
  dateTimeDigitized?: string;
  exifWidth?: number;
  exifHeight?: number;
  exposureTime?: number;
  fNumber?: number;
  iso?: number;
  focalLength?: number;
  focalLength35mm?: number;
  exposureProgram?: string;
  exposureBias?: number;
  meteringMode?: string;
  whiteBalance?: string;
  flash?: string;
  copyright?: string;
  gps?: GpsCoordinates;
  rawTags: MetadataRow[];
};

export type ImageInfo = {
  width: number;
  height: number;
  megapixels: string;
  aspectRatio: string;
};

export type SourceInference = {
  label: string;
  confidence: 'High' | 'Medium' | 'Low';
  evidence: string;
};

export type ElaResult = {
  elaUrl: string;
  baselineError: number;
  p95Error: number;
  peakError: number;
  spikeRatio: number;
  hotspotPercent: number;
  varianceScore: number;
  editedRisk: boolean;
  summary: string;
};

export type PixelForensicsResult = {
  aiPixelScore: number; // 0 to 100
  sensorNoiseFloor: number;
  chromaLumaRatio: number;
  periodicGridScore: number;
  edgeUniformityScore: number;
  signals: string[];
};

export type SignalCheckItem = {
  name: string;
  status: 'pass' | 'caution' | 'alert' | 'info';
  summary: string;
};

export type AiDetectionResult = {
  isAiGenerated: boolean;
  detectedEngine?: string;
  detectedEditor?: string;
  hasC2pa?: boolean;
  confidence: number;
  reasons: string[];
};

export type AuthenticityReport = {
  riskScore: number; // Edit / Tampering risk (0-100)
  aiScore: number; // AI synthetic likelihood (0-100)
  confidence: 'High' | 'Medium' | 'Low';
  verdict:
    | 'Likely Authentic Camera Photo'
    | 'Re-saved / Social Media Copy'
    | 'Processed / Edited Image'
    | 'High Manipulation / AI Risk';
  tone: 'emerald' | 'amber' | 'red';
  summaryNote: string;
  reasons: string[];
  checks: SignalCheckItem[];
  limitations: string[];
  aiDetection: AiDetectionResult;
  ela?: ElaResult;
  pixelForensics?: PixelForensicsResult;
};

export type InspectionResult = {
  name: string;
  extension: string;
  type: string;
  category: string;
  size: number;
  lastModified: string;
  signature: string;
  sha256?: string;
  hashNote?: string;
  reportId: string;
  image?: ImageInfo;
  previewUrl?: string;
  exif?: ExifSummary;
  pngTags: Record<string, string>;
  source: SourceInference;
  location?: ReverseLocation;
  locationError?: string;
  warnings: string[];
  authenticity?: AuthenticityReport;
};

export type ExifValue = string | number | number[];

export const HASH_SIZE_LIMIT = 80 * 1024 * 1024;
export const EXIF_SCAN_LIMIT = 12 * 1024 * 1024;

const TIFF_TAGS: Record<number, string> = {
  0x010f: 'Make',
  0x0110: 'Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'DateTime',
  0x8298: 'Copyright',
};

const EXIF_TAGS: Record<number, string> = {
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

const GPS_TAGS: Record<number, string> = {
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
  0x001d: 'GPSDateStamp',
  0x001f: 'GPSHPositioningError',
};

const TYPE_BYTE_SIZE: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  7: 1,
  9: 4,
  10: 8,
};

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 bytes';
  const units = ['bytes', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

export function fileExtension(name: string): string {
  const match = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1].toUpperCase() : 'None';
}

export function formatDateTime(value: string): string {
  const match = value.match(/^(\d{4}):(\d{2}):(\d{2})\s+(.+)$/);
  return match ? `${match[1]}-${match[2]}-${match[3]} ${match[4]}` : value;
}

export function parseExifDateMs(value?: string): number | null {
  if (!value) return null;
  const match = value.trim().match(/^(\d{4})[-:](\d{2})[-:](\d{2})(?:[T\s](\d{2}):(\d{2}):(\d{2}))?/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4] || '0');
  const minute = Number(match[5] || '0');
  const second = Number(match[6] || '0');
  const parsed = new Date(year, month, day, hour, minute, second).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function aspectRatio(width: number, height: number): string {
  if (!width || !height) return 'Unknown';
  const divisor = gcd(width, height);
  return `${width / divisor}:${height / divisor}`;
}

export function toHex(bytes: Uint8Array, max = 16): string {
  return Array.from(bytes.slice(0, max))
    .map((byte) => byte.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

export function detectSignature(bytes: Uint8Array, file: File): string {
  const ascii = new TextDecoder('latin1').decode(bytes.slice(0, 16));
  const name = file.name.toLowerCase();
  const isoBrand = ascii.slice(8, 16).toLowerCase();

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'JPEG photo/image';
  if (bytes[0] === 0x89 && ascii.slice(1, 4) === 'PNG') return 'PNG image';
  if (ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a')) return 'GIF image';
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'WebP image';
  if (ascii.includes('ftyp') && /(heic|heix|hevc|hevx|heif|mif1|msf1)/.test(isoBrand)) return 'HEIC/HEIF photo container';
  if (ascii.includes('ftyp')) return 'MP4/QuickTime media container';
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'PDF document';
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return name.endsWith('.docx') ? 'DOCX/Office Open XML document' : 'ZIP-based file';
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return 'WebM/Matroska media container';

  return `Unknown binary signature (${toHex(bytes, 8) || 'empty file'})`;
}

function readAscii(view: DataView, offset: number, count: number): string {
  const bytes: number[] = [];
  for (let i = 0; i < count && offset + i < view.byteLength; i++) {
    const value = view.getUint8(offset + i);
    if (value === 0) break;
    bytes.push(value);
  }
  return new TextDecoder('latin1').decode(new Uint8Array(bytes)).trim();
}

function readExifValue(
  view: DataView,
  tiffStart: number,
  entryOffset: number,
  littleEndian: boolean
): ExifValue | undefined {
  const type = view.getUint16(entryOffset + 2, littleEndian);
  const count = view.getUint32(entryOffset + 4, littleEndian);
  const typeSize = TYPE_BYTE_SIZE[type];
  if (!typeSize || count > 100000) return undefined;

  const byteLength = typeSize * count;
  const valueOffset =
    byteLength <= 4 ? entryOffset + 8 : tiffStart + view.getUint32(entryOffset + 8, littleEndian);

  if (valueOffset < 0 || valueOffset + byteLength > view.byteLength) return undefined;

  if (type === 2) return readAscii(view, valueOffset, count);
  if (type === 7) {
    return count <= 8
      ? Array.from(new Uint8Array(view.buffer, view.byteOffset + valueOffset, count))
      : `${count} bytes`;
  }

  const values: number[] = [];
  for (let index = 0; index < count; index++) {
    const offset = valueOffset + index * typeSize;
    if (type === 1) values.push(view.getUint8(offset));
    if (type === 3) values.push(view.getUint16(offset, littleEndian));
    if (type === 4) values.push(view.getUint32(offset, littleEndian));
    if (type === 5) {
      const numerator = view.getUint32(offset, littleEndian);
      const denominator = view.getUint32(offset + 4, littleEndian);
      values.push(denominator ? numerator / denominator : 0);
    }
    if (type === 9) values.push(view.getInt32(offset, littleEndian));
    if (type === 10) {
      const numerator = view.getInt32(offset, littleEndian);
      const denominator = view.getInt32(offset + 4, littleEndian);
      values.push(denominator ? numerator / denominator : 0);
    }
  }

  return values.length === 1 ? values[0] : values;
}

function valueToString(value: ExifValue | undefined): string {
  if (value === undefined) return '';
  if (Array.isArray(value)) {
    return value.map((item) => (Number.isInteger(item) ? String(item) : item.toFixed(6))).join(', ');
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : value.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
  }
  return value;
}

function readIfd(
  view: DataView,
  tiffStart: number,
  ifdOffset: number,
  littleEndian: boolean,
  tagMap: Record<number, string>,
  values: Record<string, ExifValue>,
  rawTags: MetadataRow[]
) {
  const absoluteOffset = tiffStart + ifdOffset;
  if (absoluteOffset < 0 || absoluteOffset + 2 > view.byteLength) return {};

  const entryCount = view.getUint16(absoluteOffset, littleEndian);
  const pointers: Record<number, number> = {};

  for (let index = 0; index < entryCount; index++) {
    const entryOffset = absoluteOffset + 2 + index * 12;
    if (entryOffset + 12 > view.byteLength) break;

    const tag = view.getUint16(entryOffset, littleEndian);
    const value = readExifValue(view, tiffStart, entryOffset, littleEndian);
    const tagName = tagMap[tag] || `Tag 0x${tag.toString(16).padStart(4, '0')}`;

    if (tag === 0x8769 || tag === 0x8825 || tag === 0xa005) {
      pointers[tag] = view.getUint32(entryOffset + 8, littleEndian);
    }

    if (tagMap[tag] && value !== undefined) {
      values[tagName] = value;
      rawTags.push({
        label: tagName,
        value: valueToString(value),
        tone: tagMap === GPS_TAGS ? 'emerald' : 'slate',
      });
    }
  }

  return pointers;
}

function mapOrientation(value?: ExifValue): string | undefined {
  const code = typeof value === 'number' ? value : undefined;
  const labels: Record<number, string> = {
    1: 'Normal',
    2: 'Mirrored horizontally',
    3: 'Rotated 180 degrees',
    4: 'Mirrored vertically',
    5: 'Mirrored and rotated 90 degrees',
    6: 'Rotated 90 degrees clockwise',
    7: 'Mirrored and rotated 270 degrees',
    8: 'Rotated 270 degrees clockwise',
  };
  return code ? `${labels[code] || 'Unknown orientation'} (${code})` : undefined;
}

function mapExposureProgram(value?: ExifValue): string | undefined {
  const code = typeof value === 'number' ? value : undefined;
  const labels: Record<number, string> = {
    0: 'Not defined',
    1: 'Manual',
    2: 'Normal program',
    3: 'Aperture priority',
    4: 'Shutter priority',
    5: 'Creative program',
    6: 'Action program',
    7: 'Portrait mode',
    8: 'Landscape mode',
  };
  return code !== undefined ? `${labels[code] || 'Unknown'} (${code})` : undefined;
}

function mapMeteringMode(value?: ExifValue): string | undefined {
  const code = typeof value === 'number' ? value : undefined;
  const labels: Record<number, string> = {
    0: 'Unknown',
    1: 'Average',
    2: 'Center-weighted average',
    3: 'Spot',
    4: 'Multi-spot',
    5: 'Pattern',
    6: 'Partial',
  };
  return code !== undefined ? `${labels[code] || 'Other'} (${code})` : undefined;
}

function mapWhiteBalance(value?: ExifValue): string | undefined {
  const code = typeof value === 'number' ? value : undefined;
  if (code === 0) return 'Auto';
  if (code === 1) return 'Manual';
  return code !== undefined ? `Unknown (${code})` : undefined;
}

function mapFlash(value?: ExifValue): string | undefined {
  const code = typeof value === 'number' ? value : undefined;
  if (code === undefined) return undefined;
  const fired = (code & 1) === 1 ? 'Flash fired' : 'Flash did not fire';
  return `${fired} (${code})`;
}

function firstNumber(value?: ExifValue): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.find((item) => Number.isFinite(item));
  return undefined;
}

export function gpsToDecimal(value?: ExifValue, ref?: ExifValue): number | undefined {
  let decimal: number;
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
  return normRef ? undefined : decimal;
}

export function formatDms(decimal: number, isLat: boolean): string {
  if (!Number.isFinite(decimal)) return '';
  const hemi = isLat ? (decimal >= 0 ? 'N' : 'S') : decimal >= 0 ? 'E' : 'W';
  const abs = Math.abs(decimal);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = ((minFloat - min) * 60).toFixed(2);
  return `${deg}° ${String(min).padStart(2, '0')}' ${sec.padStart(5, '0')}" ${hemi}`;
}

export function formatCompassHeading(deg: number, ref?: string): string {
  if (!Number.isFinite(deg)) return '';
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(normalized / 45) % 8];
  const normRef = typeof ref === 'string' ? ref.trim().toUpperCase() : '';
  const refLabel = normRef === 'M' ? 'Magnetic North' : normRef === 'T' ? 'True North' : '';
  return refLabel
    ? `${Math.round(normalized)}° ${cardinal} (${refLabel})`
    : `${Math.round(normalized)}° ${cardinal}`;
}

export function formatGpsTimestamp(dateStr?: string, timeArr?: number[]): string {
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

export function encodePlusCode(latitude: number, longitude: number): string {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return '';
  const alphabet = '23456789CFGHJMPQRVWX';
  const clampedLat = Math.max(-90, Math.min(90, latitude));
  const normLon = ((((longitude + 180) % 360) + 360) % 360) - 180;
  let latInt = Math.min(180 * 8000 - 1, Math.floor((clampedLat + 90) * 8000 + 1e-9));
  let lonInt = Math.min(360 * 8000 - 1, Math.floor((normLon + 180) * 8000 + 1e-9));

  const pairs: string[] = [];
  for (let i = 0; i < 5; i++) {
    const latDigit = alphabet[latInt % 20];
    const lonDigit = alphabet[lonInt % 20];
    pairs.unshift(`${latDigit}${lonDigit}`);
    latInt = Math.floor(latInt / 20);
    lonInt = Math.floor(lonInt / 20);
  }
  return `${pairs.slice(0, 4).join('')}+${pairs[4]}`;
}

function parseTiffExifBlock(buffer: ArrayBuffer, exifStart: number, byteLength: number): ExifSummary | null {
  if (exifStart < 0 || byteLength < 8 || exifStart + byteLength > buffer.byteLength) return null;
  const view = new DataView(buffer, exifStart, byteLength);
  const endian = readAscii(view, 0, 2);
  const littleEndian = endian === 'II';
  if (!littleEndian && endian !== 'MM') return null;
  if (view.getUint16(2, littleEndian) !== 42) return null;

  const values: Record<string, ExifValue> = {};
  const rawTags: MetadataRow[] = [];
  const ifd0Offset = view.getUint32(4, littleEndian);
  const pointers = readIfd(view, 0, ifd0Offset, littleEndian, TIFF_TAGS, values, rawTags);
  if (pointers[0x8769]) readIfd(view, 0, pointers[0x8769], littleEndian, EXIF_TAGS, values, rawTags);
  if (pointers[0x8825]) readIfd(view, 0, pointers[0x8825], littleEndian, GPS_TAGS, values, rawTags);

  const latitude = gpsToDecimal(values.GPSLatitude, values.GPSLatitudeRef);
  const longitude = gpsToDecimal(values.GPSLongitude, values.GPSLongitudeRef);
  const hasCoords =
    latitude !== undefined &&
    longitude !== undefined &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;

  const altitudeRaw = firstNumber(values.GPSAltitude);
  const altitudeRef = firstNumber(values.GPSAltitudeRef);
  const altitudeBelowSeaLevel = altitudeRef === 1;
  const altitude = altitudeRaw === undefined ? undefined : altitudeBelowSeaLevel ? -altitudeRaw : altitudeRaw;

  return {
    make: typeof values.Make === 'string' ? values.Make : undefined,
    model: typeof values.Model === 'string' ? values.Model : undefined,
    software: typeof values.Software === 'string' ? values.Software : undefined,
    lensModel: typeof values.LensModel === 'string' ? values.LensModel : undefined,
    orientation: mapOrientation(values.Orientation),
    copyright: typeof values.Copyright === 'string' ? values.Copyright : undefined,
    dateTime: typeof values.DateTime === 'string' ? formatDateTime(values.DateTime) : undefined,
    dateTimeOriginal: typeof values.DateTimeOriginal === 'string' ? formatDateTime(values.DateTimeOriginal) : undefined,
    dateTimeDigitized: typeof values.DateTimeDigitized === 'string' ? formatDateTime(values.DateTimeDigitized) : undefined,
    exifWidth: firstNumber(values.ExifImageWidth),
    exifHeight: firstNumber(values.ExifImageHeight),
    exposureTime: firstNumber(values.ExposureTime),
    fNumber: firstNumber(values.FNumber),
    iso: firstNumber(values.ISOSpeedRatings),
    focalLength: firstNumber(values.FocalLength),
    focalLength35mm: firstNumber(values.FocalLengthIn35mmFilm),
    exposureBias: firstNumber(values.ExposureBiasValue),
    exposureProgram: mapExposureProgram(values.ExposureProgram),
    meteringMode: mapMeteringMode(values.MeteringMode),
    whiteBalance: mapWhiteBalance(values.WhiteBalance),
    flash: mapFlash(values.Flash),
    gps: hasCoords
      ? {
          latitude,
          longitude,
          altitude,
          altitudeBelowSeaLevel,
          accuracyMeters: firstNumber(values.GPSHPositioningError),
          dop: firstNumber(values.GPSDOP),
          mapDatum: typeof values.GPSMapDatum === 'string' ? values.GPSMapDatum : undefined,
          imageDirection: firstNumber(values.GPSImgDirection),
          imageDirectionRef: typeof values.GPSImgDirectionRef === 'string' ? values.GPSImgDirectionRef : undefined,
          speed: firstNumber(values.GPSSpeed),
          speedRef: typeof values.GPSSpeedRef === 'string' ? values.GPSSpeedRef : undefined,
          dateStamp: typeof values.GPSDateStamp === 'string' ? values.GPSDateStamp : undefined,
          timeStamp: Array.isArray(values.GPSTimeStamp) ? values.GPSTimeStamp : undefined,
          source: 'EXIF GPS IFD',
        }
      : undefined,
    rawTags,
  };
}

export function parseJpegExif(buffer: ArrayBuffer): ExifSummary | null {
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

export function parseWebpExif(buffer: ArrayBuffer): ExifSummary | null {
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

export function parsePngChunks(buffer: ArrayBuffer): { textTags: Record<string, string>; exif: ExifSummary | null } {
  const bytes = new Uint8Array(buffer);
  if (
    bytes.length < 16 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47
  ) {
    return { textTags: {}, exif: null };
  }

  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const textTags: Record<string, string> = {};
  let exif: ExifSummary | null = null;
  let offset = 8;

  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset, false);
    const type = new TextDecoder('latin1').decode(bytes.slice(offset + 4, offset + 8));
    const dataStart = offset + 8;
    if (dataStart + length > bytes.length) break;

    if (type === 'tEXt' || type === 'iTXt') {
      const chunkBytes = bytes.slice(dataStart, dataStart + Math.min(length, 16384));
      const nullIdx = chunkBytes.indexOf(0);
      if (nullIdx > 0) {
        const key = decoder.decode(chunkBytes.slice(0, nullIdx)).trim();
        const val = decoder.decode(chunkBytes.slice(nullIdx + 1)).replace(/\0+/g, ' ').trim();
        if (key && val) textTags[key] = val.slice(0, 400);
      }
    } else if (type === 'eXIf') {
      const parsed = parseTiffExifBlock(buffer, dataStart, length);
      if (parsed) exif = parsed;
    } else if (type === 'IEND') {
      break;
    }

    offset = dataStart + length + 4;
  }

  return { textTags, exif };
}

function parseXmpCoordinate(rawVal: string): number | undefined {
  if (!rawVal || !rawVal.trim()) return undefined;
  const trimmed = rawVal.trim();
  const hemiMatch = trimmed.match(/([NSEW])$/i);
  const hemi = hemiMatch ? hemiMatch[1].toUpperCase() : '';
  const body = hemiMatch ? trimmed.slice(0, -1).trim() : trimmed;
  const parts = body
    .split(',')
    .map((p) => Number(p.trim()))
    .filter((n) => Number.isFinite(n));
  if (parts.length === 0) return undefined;

  let decimal: number;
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

export function parseXmpGpsFromText(text: string): GpsCoordinates | undefined {
  if (!text || !text.includes('GPS')) return undefined;
  const readTag = (name: string) => {
    const elMatch = text.match(new RegExp(`<${name}>([^<]+)</${name}>`, 'i'));
    if (elMatch) return elMatch[1].trim();
    const attrMatch = text.match(new RegExp(`${name}=["']([^"']+)["']`, 'i'));
    return attrMatch ? attrMatch[1].trim() : '';
  };

  const latitude = parseXmpCoordinate(readTag('exif:GPSLatitude'));
  const longitude = parseXmpCoordinate(readTag('exif:GPSLongitude'));
  if (
    latitude === undefined ||
    longitude === undefined ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return undefined;
  }

  let altitude: number | undefined;
  const altRaw = readTag('exif:GPSAltitude');
  if (altRaw) {
    if (altRaw.includes('/')) {
      const [num, den] = altRaw.split('/').map(Number);
      if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) altitude = num / den;
    } else if (Number.isFinite(Number(altRaw))) {
      altitude = Number(altRaw);
    }
  }

  const altRef = readTag('exif:GPSAltitudeRef');
  const dirRaw = readTag('exif:GPSImgDirection');
  let imageDirection: number | undefined;
  if (dirRaw && dirRaw.includes('/')) {
    const [num, den] = dirRaw.split('/').map(Number);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) imageDirection = num / den;
  } else if (dirRaw && Number.isFinite(Number(dirRaw))) {
    imageDirection = Number(dirRaw);
  }

  return {
    latitude,
    longitude,
    altitude: altRef === '1' && altitude !== undefined ? -Math.abs(altitude) : altitude,
    altitudeBelowSeaLevel: altRef === '1',
    imageDirection,
    imageDirectionRef: readTag('exif:GPSImgDirectionRef') || undefined,
    source: 'XMP Metadata',
  };
}

export function inferSource(
  file: File,
  exif?: ExifSummary | null,
  pngTags: Record<string, string> = {},
  image?: ImageInfo
): SourceInference {
  const evidence = [exif?.make, exif?.model, exif?.software, pngTags.Software, pngTags.Source]
    .filter(Boolean)
    .join(' / ');
  const haystack = evidence.toLowerCase();

  if (haystack.includes('iphone')) return { label: 'Apple iPhone camera', confidence: 'High', evidence };
  if (haystack.includes('ipad')) return { label: 'Apple iPad camera', confidence: 'High', evidence };
  if (haystack.includes('apple')) return { label: 'Apple device camera', confidence: 'Medium', evidence };

  const androidBrands = [
    'samsung',
    'google',
    'pixel',
    'huawei',
    'honor',
    'tecno',
    'infinix',
    'itel',
    'xiaomi',
    'redmi',
    'oppo',
    'vivo',
    'oneplus',
    'motorola',
    'nokia',
    'sony mobile',
  ];
  if (androidBrands.some((brand) => haystack.includes(brand)) || /\bsm-[a-z0-9]/i.test(exif?.model || '')) {
    return { label: 'Android phone/tablet camera', confidence: 'High', evidence };
  }

  const cameraBrands = [
    'canon',
    'nikon',
    'fujifilm',
    'olympus',
    'panasonic',
    'leica',
    'pentax',
    'kodak',
    'gopro',
    'dji',
    'sony',
  ];
  if (cameraBrands.some((brand) => haystack.includes(brand))) {
    return { label: 'Digital camera or action camera', confidence: 'High', evidence };
  }

  if (haystack.includes('whatsapp') || haystack.includes('instagram') || haystack.includes('facebook')) {
    return { label: 'Exported through social/messaging app', confidence: 'Medium', evidence };
  }

  const maxSide = image ? Math.max(image.width, image.height) : 0;
  if (
    !exif?.make &&
    file.type === 'image/jpeg' &&
    (/whatsapp|wa0\d+/i.test(file.name) || maxSide === 1600 || maxSide === 1280 || maxSide === 2048)
  ) {
    return {
      label: 'Likely social/messaging re-save (EXIF stripped)',
      confidence: 'Medium',
      evidence: `JPEG sized to ${image ? `${image.width}×${image.height}` : 'standard web width'} with camera EXIF removed.`,
    };
  }

  if (/\.(heic|heif)$/i.test(file.name)) {
    return {
      label: 'Likely phone/tablet HEIC photo',
      confidence: 'Medium',
      evidence: 'HEIC/HEIF is commonly produced by iPhone, iPad, and newer Android devices.',
    };
  }

  if (exif?.rawTags.length) {
    return {
      label: 'Camera/source metadata found',
      confidence: 'Low',
      evidence: evidence || `${exif.rawTags.length} EXIF tag(s)`,
    };
  }

  if (file.type.startsWith('image/')) {
    return {
      label: 'No embedded camera source found',
      confidence: 'Low',
      evidence: 'Camera metadata was removed (typical of WhatsApp/Facebook shares, screenshots, or exports).',
    };
  }

  return { label: 'General file upload', confidence: 'Low', evidence: file.type || fileExtension(file.name) };
}

export async function safeParseJson<T>(response: Response): Promise<T | null> {
  try {
    const raw = await response.text();
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('<')) return null;
    return JSON.parse(trimmed) as T;
  } catch {
    return null;
  }
}

export async function resolveLocation(
  gps: GpsCoordinates,
  fetchFn: typeof fetch = fetch
): Promise<ReverseLocation> {
  const latStr = gps.latitude.toFixed(7);
  const lonStr = gps.longitude.toFixed(7);
  const fallbackPlusCode = encodePlusCode(gps.latitude, gps.longitude);

  // 1. Primary: First-party server route (rate-limited Nominatim + server BigDataCloud fallback)
  try {
    const params = new URLSearchParams({ lat: latStr, lon: lonStr });
    const response = await fetchFn(`/api/metadata/reverse-geocode?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    const data = await safeParseJson<ReverseLocation & { error?: string }>(response);
    if (response.ok && data && !data.error && data.displayName) {
      return {
        ...data,
        plusCode: data.plusCode || fallbackPlusCode,
      };
    }
  } catch {
    // Fall through to direct browser fallback
  }

  // 2. Fallback A: Direct BigDataCloud CORS JSON endpoint
  try {
    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(latStr)}&longitude=${encodeURIComponent(lonStr)}&localityLanguage=en`;
    const bdcRes = await fetchFn(bdcUrl, { headers: { Accept: 'application/json' } });
    const bdc = await safeParseJson<{
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
      countryCode?: string;
      postcode?: string;
      plusCode?: string;
    }>(bdcRes);

    if (bdcRes.ok && bdc && (bdc.city || bdc.locality || bdc.countryName)) {
      const suburb = bdc.locality && bdc.locality !== bdc.city ? bdc.locality : undefined;
      const city = bdc.city || bdc.locality;
      const state = bdc.principalSubdivision;
      const country = bdc.countryName;
      return {
        displayName: [suburb, city, state, country].filter(Boolean).join(', '),
        suburb,
        city,
        state,
        postcode: bdc.postcode || undefined,
        country,
        countryCode: bdc.countryCode?.toUpperCase(),
        plusCode: bdc.plusCode || fallbackPlusCode,
        source: 'BigDataCloud Direct Fallback',
        attribution: 'Administrative area resolution via BigDataCloud',
      };
    }
  } catch {
    // Fall through to direct Nominatim
  }

  // 3. Fallback B: Direct OpenStreetMap Nominatim
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(latStr)}&lon=${encodeURIComponent(lonStr)}&zoom=18&addressdetails=1&accept-language=en`;
    const nomRes = await fetchFn(nomUrl, { headers: { Accept: 'application/json' } });
    const nom = await safeParseJson<{
      name?: string;
      display_name?: string;
      error?: string;
      address?: Record<string, string | undefined>;
    }>(nomRes);
    if (nomRes.ok && nom && !nom.error && nom.display_name) {
      const addr = nom.address || {};
      const street = [addr.house_number, addr.road || addr.pedestrian || addr.footway].filter(Boolean).join(' ');
      return {
        displayName: nom.display_name,
        landmark: (nom.name && nom.name !== street ? nom.name : undefined) || addr.amenity || addr.building,
        street: street || undefined,
        suburb: addr.neighbourhood || addr.suburb || addr.quarter,
        city: addr.city || addr.town || addr.village || addr.municipality || addr.county,
        state: addr.state || addr.region,
        postcode: addr.postcode,
        country: addr.country,
        countryCode: addr.country_code?.toUpperCase(),
        plusCode: fallbackPlusCode,
        source: 'OpenStreetMap Direct Fallback',
        attribution: 'Place names © OpenStreetMap contributors',
      };
    }
  } catch {
    // Fall through to offline Plus Code pin
  }

  return {
    displayName: `GPS Pin ${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)} (Offline Lookup)`,
    plusCode: fallbackPlusCode,
    source: 'Offline GPS Coordinates & Plus Code',
    attribution: 'Computed locally from embedded EXIF coordinates',
  };
}

export function detectAiAndSoftware(
  file: File,
  exif?: ExifSummary | null,
  pngTags: Record<string, string> = {},
  rawHeaderText = ''
): AiDetectionResult {
  const software = (exif?.software || '').toLowerCase();
  const filename = file.name.toLowerCase();
  const exifText = (exif?.rawTags.map((t) => `${t.label}:${t.value}`).join(' ') || '').toLowerCase();
  const pngText = Object.entries(pngTags)
    .map(([k, v]) => `${k}:${v}`)
    .join(' ')
    .toLowerCase();
  const combined = `${software}\n${exifText}\n${pngText}\n${rawHeaderText.toLowerCase()}`;

  const hasC2pa = combined.includes('c2pa') || combined.includes('jumb');
  const aiGenerators = [
    { name: 'IPTC / C2PA Algorithmic AI Tag', keywords: ['trainedalgorithmicmedia', 'compositewithtrainedalgorithmicmedia'] },
    { name: 'Midjourney', keywords: ['midjourney', 'mj_'] },
    { name: 'OpenAI / DALL-E / ChatGPT / Sora', keywords: ['dall-e', 'dalle', 'openai', 'gpt-4o', 'chatgpt', 'sora'] },
    { name: 'Stable Diffusion / ComfyUI / Automatic1111', keywords: ['stable diffusion', 'stablediffusion', 'automatic1111', 'comfyui', 'negative prompt:'] },
    { name: 'Google Imagen / Gemini / SynthID', keywords: ['made with google ai', 'synthid', 'google imagen'] },
    { name: 'Flux / Black Forest Labs', keywords: ['flux.1', 'black forest labs'] },
    { name: 'Adobe Firefly', keywords: ['adobe firefly', 'firefly'] },
    { name: 'Bing Image Creator', keywords: ['bing image creator', 'bingimagecreator'] },
    { name: 'Ideogram / Recraft / Leonardo.Ai', keywords: ['ideogram', 'recraft', 'leonardo.ai'] },
    { name: 'StarryAI', keywords: ['starryai'] },
  ];

  for (const gen of aiGenerators) {
    if (gen.keywords.some((k) => combined.includes(k) || filename.includes(k))) {
      return {
        isAiGenerated: true,
        detectedEngine: gen.name,
        hasC2pa,
        confidence: 95,
        reasons: [`Embedded metadata or container tags identify AI generator: ${gen.name}`],
      };
    }
  }

  const editors = [
    { name: 'Adobe Photoshop', keywords: ['photoshop'] },
    { name: 'Adobe Lightroom', keywords: ['lightroom'] },
    { name: 'GIMP', keywords: ['gimp'] },
    { name: 'Canva', keywords: ['canva'] },
    { name: 'Affinity Photo', keywords: ['affinity'] },
    { name: 'Snapseed', keywords: ['snapseed'] },
    { name: 'CapCut', keywords: ['capcut'] },
    { name: 'Picsart', keywords: ['picsart'] },
    { name: 'Pixelmator', keywords: ['pixelmator'] },
    { name: 'Pixlr', keywords: ['pixlr'] },
  ];

  const matchedEditor = editors.find((e) => e.keywords.some((k) => combined.includes(k)));
  if (matchedEditor) {
    return {
      isAiGenerated: false,
      detectedEditor: matchedEditor.name,
      hasC2pa,
      confidence: 88,
      reasons: [`Image editing software signature detected: ${matchedEditor.name}`],
    };
  }

  return {
    isAiGenerated: false,
    hasC2pa,
    confidence: 10,
    reasons: [],
  };
}

export async function computeLocalizedELA(file: File): Promise<ElaResult | undefined> {
  if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp)$/i.test(file.name)) return undefined;

  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not load image for ELA'));
      i.src = imgUrl;
    });

    const maxDim = 1024;
    let w = img.naturalWidth || 800;
    let h = img.naturalHeight || 600;
    if (w > maxDim || h > maxDim) {
      if (w > h) {
        h = Math.max(16, Math.round((h * maxDim) / w));
        w = maxDim;
      } else {
        w = Math.max(16, Math.round((w * maxDim) / h));
        h = maxDim;
      }
    }

    const canvasA = document.createElement('canvas');
    canvasA.width = w;
    canvasA.height = h;
    const ctxA = canvasA.getContext('2d', { willReadFrequently: true });
    if (!ctxA) return undefined;
    ctxA.drawImage(img, 0, 0, w, h);

    const jpegDataUrl = canvasA.toDataURL('image/jpeg', 0.9);
    const imgB = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not decode recompressed JPEG'));
      i.src = jpegDataUrl;
    });

    const canvasB = document.createElement('canvas');
    canvasB.width = w;
    canvasB.height = h;
    const ctxB = canvasB.getContext('2d', { willReadFrequently: true });
    if (!ctxB) return undefined;
    ctxB.drawImage(imgB, 0, 0, w, h);

    const dataA = ctxA.getImageData(0, 0, w, h);
    const dataB = ctxB.getImageData(0, 0, w, h);
    const elaData = ctxA.createImageData(w, h);
    const perPixelDiff = new Float32Array(w * h);

    const boost = 16;
    for (let p = 0; p < w * h; p++) {
      const idx = p * 4;
      const dr = Math.abs(dataA.data[idx] - dataB.data[idx]);
      const dg = Math.abs(dataA.data[idx + 1] - dataB.data[idx + 1]);
      const db = Math.abs(dataA.data[idx + 2] - dataB.data[idx + 2]);
      const lumDiff = 0.299 * dr + 0.587 * dg + 0.114 * db;
      perPixelDiff[p] = lumDiff;

      elaData.data[idx] = Math.min(255, dr * boost);
      elaData.data[idx + 1] = Math.min(255, dg * boost);
      elaData.data[idx + 2] = Math.min(255, db * boost);
      elaData.data[idx + 3] = 255;
    }

    ctxA.putImageData(elaData, 0, 0);
    const elaUrl = canvasA.toDataURL('image/png');

    // Analyze 8x8 localized blocks so busy camera textures do not trigger false positives
    const blockMeans: number[] = [];
    const cols = Math.floor(w / 8);
    const rows = Math.floor(h / 8);
    for (let by = 0; by < rows; by++) {
      for (let bx = 0; bx < cols; bx++) {
        let sum = 0;
        for (let dy = 0; dy < 8; dy++) {
          const rowStart = (by * 8 + dy) * w + bx * 8;
          for (let dx = 0; dx < 8; dx++) {
            sum += perPixelDiff[rowStart + dx];
          }
        }
        blockMeans.push(sum / 64);
      }
    }

    if (!blockMeans.length) return undefined;

    const sorted = blockMeans.slice().sort((a, b) => a - b);
    const baselineError = sorted[Math.floor(sorted.length * 0.5)];
    const p95Error = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    const peakError = sorted[sorted.length - 1];
    const spikeRatio = baselineError > 0.25 ? p95Error / baselineError : p95Error > 2.5 ? 6 : 1;

    const hotspotThreshold = Math.max(baselineError * 2.4 + 2.2, 5.5);
    let hotspotCount = 0;
    for (let i = 0; i < blockMeans.length; i++) {
      if (blockMeans[i] > hotspotThreshold) hotspotCount++;
    }
    const hotspotPercent = (hotspotCount / blockMeans.length) * 100;

    // Score localized splice anomalies (high hotspot + uneven spike ratio) rather than global edge energy
    const ratioScore = Math.max(0, Math.min(55, (spikeRatio - 2.1) * 15));
    const spotScore = Math.max(0, Math.min(45, hotspotPercent * 2.8));
    const varianceScore = Math.min(100, Math.round(ratioScore + spotScore));
    const editedRisk = varianceScore >= 42 && (spikeRatio >= 2.8 || hotspotPercent >= 6);

    const summary = editedRisk
      ? `Localized compression mismatch detected (${hotspotPercent.toFixed(1)}% hotspot blocks, ${spikeRatio.toFixed(1)}× spike above baseline).`
      : varianceScore >= 22
        ? `Mild localized variance (${hotspotPercent.toFixed(1)}% hotspot blocks, ${spikeRatio.toFixed(1)}× spike) — typical of edges, text, or light retouching.`
        : `Uniform 8×8 compression profile (${spikeRatio.toFixed(1)}× spike ratio) — consistent with a single-save capture.`;

    return {
      elaUrl,
      baselineError: Number(baselineError.toFixed(2)),
      p95Error: Number(p95Error.toFixed(2)),
      peakError: Number(peakError.toFixed(2)),
      spikeRatio: Number(spikeRatio.toFixed(2)),
      hotspotPercent: Number(hotspotPercent.toFixed(1)),
      varianceScore,
      editedRisk,
      summary,
    };
  } catch (err) {
    console.error('Localized ELA error:', err);
    return undefined;
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export async function analyzePixelForensics(file: File): Promise<PixelForensicsResult | undefined> {
  if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp)$/i.test(file.name)) return undefined;

  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not decode image for pixel analysis'));
      i.src = imgUrl;
    });

    const sampleSize = 256;
    const w = Math.min(sampleSize, img.naturalWidth || sampleSize);
    const h = Math.min(sampleSize, img.naturalHeight || sampleSize);
    if (w < 32 || h < 32) return undefined;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return undefined;

    // Sample center crop at native pixel scale when large to avoid rescaling artifacts
    const sx = img.naturalWidth > w ? Math.floor((img.naturalWidth - w) / 2) : 0;
    const sy = img.naturalHeight > h ? Math.floor((img.naturalHeight - h) / 2) : 0;
    const sw = img.naturalWidth > w ? w : img.naturalWidth;
    const sh = img.naturalHeight > h ? h : img.naturalHeight;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

    const { data } = ctx.getImageData(0, 0, w, h);
    const luma = new Float32Array(w * h);
    const chroma = new Float32Array(w * h);
    for (let p = 0; p < w * h; p++) {
      const idx = p * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      luma[p] = 0.299 * r + 0.587 * g + 0.114 * b;
      chroma[p] = Math.abs(r - g) + Math.abs(b - g);
    }

    // Measure high-pass micro-noise on non-saturated pixels & parity grid (2x2 upsampling periodicity)
    let smoothSamples = 0;
    let smoothNoiseSum = 0;
    let chromaNoiseSum = 0;
    let evenGridDiff = 0;
    let oddGridDiff = 0;
    let totalInterior = 0;

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const center = luma[idx];
        const lap = Math.abs(center * 4 - luma[idx - 1] - luma[idx + 1] - luma[idx - w] - luma[idx + w]) / 4;
        const grad = Math.abs(luma[idx + 1] - luma[idx - 1]) + Math.abs(luma[idx + w] - luma[idx - w]);
        const cLap = Math.abs(chroma[idx] * 2 - chroma[idx - 1] - chroma[idx + 1]) / 2;

        if (grad < 10 && center > 15 && center < 240) {
          smoothSamples++;
          smoothNoiseSum += lap;
          chromaNoiseSum += cLap;
        }

        if ((x % 2) === (y % 2)) evenGridDiff += lap;
        else oddGridDiff += lap;
        totalInterior++;
      }
    }

    const sensorNoiseFloor = smoothSamples > 40 ? smoothNoiseSum / smoothSamples : 1.5;
    const chromaLumaRatio = smoothSamples > 40 && smoothNoiseSum > 0.1 ? chromaNoiseSum / smoothNoiseSum : 0.9;
    const avgEven = totalInterior ? evenGridDiff / (totalInterior / 2) : 1;
    const avgOdd = totalInterior ? oddGridDiff / (totalInterior / 2) : 1;
    const gridAsymmetry = avgOdd > 0.05 ? Math.abs(avgEven - avgOdd) / Math.max(avgEven, avgOdd) : 0;
    const periodicGridScore = Math.min(100, Math.round(gridAsymmetry * 350));

    // Heuristic pixel synthetic probability (kept conservative to minimize false positives)
    const signals: string[] = [];
    let aiPixelScore = 0;

    if (smoothSamples > 120 && sensorNoiseFloor < 0.65) {
      aiPixelScore += 28;
      signals.push('Unusually smooth flat regions lacking natural camera sensor shot noise.');
    } else if (sensorNoiseFloor >= 1.1) {
      signals.push('Healthy camera sensor micro-noise floor observed in smooth tones.');
    }

    if (periodicGridScore >= 28) {
      aiPixelScore += 24;
      signals.push(`Subtle 2×2 upsampling periodicity detected (${periodicGridScore}%), common in generative upscalers.`);
    }

    if (smoothSamples > 120 && chromaLumaRatio < 0.35) {
      aiPixelScore += 14;
      signals.push('Suppressive chroma-noise coupling in midtones (often seen in heavy AI smoothing filters).');
    }

    return {
      aiPixelScore: Math.min(80, Math.round(aiPixelScore)),
      sensorNoiseFloor: Number(sensorNoiseFloor.toFixed(2)),
      chromaLumaRatio: Number(chromaLumaRatio.toFixed(2)),
      periodicGridScore,
      edgeUniformityScore: smoothSamples,
      signals,
    };
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export function evaluateAuthenticity(params: {
  file: File;
  exif?: ExifSummary | null;
  image?: ImageInfo;
  ela?: ElaResult;
  aiDetect?: AiDetectionResult;
  pixelForensics?: PixelForensicsResult;
  pngTags?: Record<string, string>;
}): AuthenticityReport {
  const { file, exif, image, ela, aiDetect, pixelForensics, pngTags = {} } = params;
  const ai = aiDetect || detectAiAndSoftware(file, exif, pngTags);

  let riskScore = 0;
  let aiScore = ai.isAiGenerated ? 92 : pixelForensics?.aiPixelScore || 0;
  const reasons: string[] = [];
  const checks: SignalCheckItem[] = [];
  const limitations: string[] = [
    'Metadata-free images (WhatsApp, Instagram, screenshots) cannot prove camera origin cryptographically.',
    'Error Level Analysis (ELA) works best on JPEG edits; uniform PNG/WebP graphics may show low splice scores even if edited earlier.',
  ];

  // 1. Metadata & AI / Software provenance
  if (ai.isAiGenerated) {
    riskScore += 55;
    reasons.push(`AI generator provenance confirmed (${ai.detectedEngine}).`);
    checks.push({
      name: 'Metadata & AI Provenance',
      status: 'alert',
      summary: `Explicit tag match: ${ai.detectedEngine}`,
    });
  } else if (ai.detectedEditor) {
    riskScore += 28;
    reasons.push(`Editing software signature found (${ai.detectedEditor}).`);
    checks.push({
      name: 'Metadata & Software Origin',
      status: 'caution',
      summary: `Edited or exported with ${ai.detectedEditor}.`,
    });
  } else if (exif?.make && exif?.model) {
    const captureMeta = [
      exif.make,
      exif.model,
      exif.lensModel ? `Lens: ${exif.lensModel}` : '',
      exif.iso ? `ISO ${exif.iso}` : '',
    ]
      .filter(Boolean)
      .join(' • ');
    reasons.push(`Hardware camera EXIF verified (${exif.make} ${exif.model}).`);
    checks.push({
      name: 'Hardware Camera EXIF',
      status: 'pass',
      summary: captureMeta,
    });
  } else if (file.type.startsWith('image/')) {
    const maxSide = image ? Math.max(image.width, image.height) : 0;
    const looksSocial = maxSide === 1600 || maxSide === 1280 || maxSide === 2048 || /whatsapp|wa0/i.test(file.name);
    riskScore += looksSocial ? 14 : 18;
    reasons.push(
      looksSocial
        ? 'Camera EXIF headers were stripped (pattern matches WhatsApp/social media re-saving).'
        : 'Camera EXIF headers are missing or stripped — hardware origin cannot be verified.'
    );
    checks.push({
      name: 'Hardware Camera EXIF',
      status: 'caution',
      summary: looksSocial ? 'Stripped (consistent with social/messaging export)' : 'Missing / stripped',
    });
  }

  // 2. Dimension & Timestamp consistency checks
  if (exif && image) {
    const dimensionFlags: string[] = [];
    if (
      exif.exifWidth &&
      exif.exifHeight &&
      (Math.abs(exif.exifWidth - image.width) > 16 || Math.abs(exif.exifHeight - image.height) > 16) &&
      !(Math.abs(exif.exifWidth - image.height) <= 16 && Math.abs(exif.exifHeight - image.width) <= 16)
    ) {
      riskScore += 16;
      dimensionFlags.push(
        `EXIF records ${exif.exifWidth}×${exif.exifHeight} px, but file is ${image.width}×${image.height} px (cropped or resized).`
      );
    }

    const origMs = parseExifDateMs(exif.dateTimeOriginal);
    const digMs = parseExifDateMs(exif.dateTimeDigitized);
    const modExifMs = parseExifDateMs(exif.dateTime);
    if (origMs && digMs && Math.abs(origMs - digMs) > 60_000 * 60) {
      riskScore += 12;
      dimensionFlags.push('Capture time differs from digitization timestamp by more than 1 hour.');
    }
    if (origMs && modExifMs && modExifMs - origMs > 60_000 * 5) {
      riskScore += 10;
      dimensionFlags.push('EXIF DateTime was updated after DateTimeOriginal (file resaved in an app).');
    }

    if (dimensionFlags.length) {
      dimensionFlags.forEach((f) => reasons.push(f));
      checks.push({
        name: 'Dimension & Clock Integrity',
        status: 'caution',
        summary: dimensionFlags[0],
      });
    } else if (exif.dateTimeOriginal || exif.exifWidth) {
      checks.push({
        name: 'Dimension & Clock Integrity',
        status: 'pass',
        summary: 'Pixel dimensions and capture timestamps are internally consistent.',
      });
    }
  }

  // 3. Localized 8x8 ELA splice analysis
  if (ela) {
    if (ela.editedRisk || ela.varianceScore >= 48) {
      riskScore += 30;
      reasons.push(ela.summary);
      checks.push({
        name: 'Localized 8×8 ELA Splice Check',
        status: 'alert',
        summary: ela.summary,
      });
    } else if (ela.varianceScore >= 24) {
      riskScore += 10;
      reasons.push(ela.summary);
      checks.push({
        name: 'Localized 8×8 ELA Splice Check',
        status: 'caution',
        summary: ela.summary,
      });
    } else {
      reasons.push(ela.summary);
      checks.push({
        name: 'Localized 8×8 ELA Splice Check',
        status: 'pass',
        summary: ela.summary,
      });
    }
  }

  // 4. Sensor micro-noise & pixel synthetic check
  if (pixelForensics) {
    if (!ai.isAiGenerated && pixelForensics.aiPixelScore >= 40) {
      riskScore += 18;
      aiScore = Math.max(aiScore, pixelForensics.aiPixelScore);
      reasons.push(`Pixel texture anomalies noted (${pixelForensics.signals.join(' ')})`);
      checks.push({
        name: 'Sensor Noise & Pixel Texture',
        status: 'caution',
        summary: pixelForensics.signals[0] || `AI pixel score ${pixelForensics.aiPixelScore}%`,
      });
    } else {
      checks.push({
        name: 'Sensor Noise & Pixel Texture',
        status: ai.isAiGenerated ? 'alert' : 'pass',
        summary:
          pixelForensics.signals[0] ||
          `Sensor noise floor ${pixelForensics.sensorNoiseFloor}, 2×2 grid score ${pixelForensics.periodicGridScore}%`,
      });
    }
  }

  riskScore = Math.min(100, Math.round(riskScore));
  aiScore = Math.min(100, Math.round(aiScore));

  // Confidence calibration: transparent about missing EXIF or small resolution
  let confidence: AuthenticityReport['confidence'] = 'High';
  if (!exif?.make && !ai.isAiGenerated && !ai.detectedEditor) {
    confidence = 'Medium';
  }
  if (image && Math.min(image.width, image.height) < 320) {
    confidence = 'Low';
    limitations.push('Low pixel resolution (<320px) limits sensor noise and 8×8 compression accuracy.');
  }

  let verdict: AuthenticityReport['verdict'] = 'Likely Authentic Camera Photo';
  let tone: AuthenticityReport['tone'] = 'emerald';
  let summaryNote = 'Camera headers, localized compression blocks, and sensor noise look consistent with an authentic capture.';

  if (ai.isAiGenerated || riskScore >= 55 || aiScore >= 70) {
    verdict = 'High Manipulation / AI Risk';
    tone = 'red';
    summaryNote = ai.isAiGenerated
      ? `Strong evidence of AI image generation (${ai.detectedEngine}).`
      : 'Strong localized editing or multiple structural anomalies detected.';
  } else if (riskScore >= 25 || ai.detectedEditor) {
    verdict = 'Processed / Edited Image';
    tone = 'amber';
    summaryNote = 'Signs of photo editing, cropping, or software re-saving were found.';
  } else if (!exif?.make && file.type.startsWith('image/')) {
    verdict = 'Re-saved / Social Media Copy';
    tone = 'amber';
    summaryNote = 'No splice or AI signature found, but camera EXIF was stripped (common on WhatsApp, Instagram, and screenshots).';
  }

  return {
    riskScore,
    aiScore,
    confidence,
    verdict,
    tone,
    summaryNote,
    reasons,
    checks,
    limitations,
    aiDetection: ai,
    ela,
    pixelForensics,
  };
}
