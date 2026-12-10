export const simGuardReleases = [
  {
    id: '0.3.0',
    version: '0.3.0',
    releasedAt: 'December 9, 2026',
    filename: 'SimGuard-v0.3.0.apk',
    notes: 'Optional location sharing with fix accuracy/time and owner-controlled Find Hub links.',
  },
  {
    id: '0.2.0',
    version: '0.2.0',
    releasedAt: 'December 8, 2026',
    filename: 'SimGuard-v0.2.0.apk',
    notes: 'Verified trusted-email setup and server-side email delivery.',
  },
  {
    id: '0.1',
    version: '0.1',
    releasedAt: 'Previous release',
    filename: 'SimGuard.apk',
    notes: 'Initial SimGuard APK release.',
  },
] as const

// Add future releases at the top and retain older entries so the download history stays available.
export const latestSimGuardRelease = simGuardReleases[0]
