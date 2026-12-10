import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'SimGuard Android app — email alerts when a SIM card is removed or changed'
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          overflow: 'hidden',
          background: '#071a34',
          color: '#f8fafc',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -110,
            top: -220,
            width: 640,
            height: 640,
            borderRadius: 320,
            background: 'radial-gradient(circle, rgba(56,214,197,0.22) 0%, rgba(56,214,197,0) 70%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 460,
            bottom: -330,
            width: 700,
            height: 700,
            borderRadius: 350,
            background: 'radial-gradient(circle, rgba(49,91,154,0.28) 0%, rgba(49,91,154,0) 72%)',
          }}
        />

        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '50px 66px',
            position: 'relative',
          }}
        >
          <div style={{ width: 650, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 42 }}>
              <svg width="54" height="62" viewBox="0 0 54 62" fill="none">
                <path d="M27 3 49 11v17c0 14-9 25-22 31C14 53 5 42 5 28V11L27 3Z" fill="#38D6C5" />
                <rect x="17" y="20" width="20" height="22" rx="3" fill="#071A34" />
                <path d="M22 25h10M22 30h10M22 35h6" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ fontSize: 25, fontWeight: 800, letterSpacing: 1.5 }}>SimGuard</span>
                <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 3, color: '#87e9dd' }}>ANDROID SECURITY</span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                border: '1px solid rgba(56,214,197,0.35)',
                background: 'rgba(56,214,197,0.09)',
                color: '#a5f3eb',
                borderRadius: 999,
                padding: '9px 15px',
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: 1.1,
                marginBottom: 22,
                width: 245,
              }}
            >
              PRIVATE EMAIL ALERTS
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', fontSize: 56, lineHeight: 1.08, fontWeight: 800, letterSpacing: -1.8 }}>
              <span>SIM Card Change</span>
              <span>Alerts for Android</span>
            </div>
            <div style={{ display: 'flex', marginTop: 22, fontSize: 21, lineHeight: 1.45, color: '#cbd5e1', width: 600 }}>
              Email alerts when Android reports a SIM removal or subscription change.
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 34, fontSize: 15, color: '#cbd5e1' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4L19 6" stroke="#38D6C5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Trusted inbox
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4L19 6" stroke="#38D6C5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Test emails on demand
              </div>
            </div>

            <div style={{ display: 'flex', marginTop: 36, fontSize: 15, fontWeight: 600, color: '#94a3b8' }}>
              itservicesfreetown.com/simguard
            </div>
          </div>

          <div
            style={{
              width: 344,
              height: 492,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 48,
              padding: 12,
              background: 'linear-gradient(145deg, rgba(255,255,255,0.24), rgba(255,255,255,0.06))',
              border: '1px solid rgba(255,255,255,0.22)',
              boxShadow: '0 28px 80px rgba(0,0,0,0.28)',
              transform: 'rotate(2deg)',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 37,
                padding: 24,
                background: '#f8fafc',
                color: '#0f172a',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: '#0f766e' }}>DEVICE STATUS</span>
                  <span style={{ fontSize: 22, fontWeight: 800 }}>SimGuard</span>
                </div>
                <div style={{ width: 45, height: 45, borderRadius: 15, background: '#ccfbf1', color: '#0f766e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800 }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4L19 6" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
              </div>

              <div style={{ display: 'flex', padding: 17, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 18, marginBottom: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: '#dcfce7', color: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 800, marginRight: 13 }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4L19 6" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <span style={{ fontSize: 12, color: '#64748b', fontWeight: 700, letterSpacing: 0.7 }}>SIM BASELINE</span>
                  <span style={{ fontSize: 17, fontWeight: 700 }}>Saved</span>
                </div>
              </div>

              <div style={{ display: 'flex', padding: 17, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 18, marginBottom: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800, marginRight: 13 }}>
                  @
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <span style={{ fontSize: 12, color: '#64748b', fontWeight: 700, letterSpacing: 0.7 }}>EMAIL ALERTS</span>
                  <span style={{ fontSize: 17, fontWeight: 700 }}>Configured</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', padding: 18, background: '#ecfdf5', border: '1px solid #ccfbf1', borderRadius: 18, marginTop: 7 }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: '#134e4a', marginBottom: 7 }}>Your inbox, your choice.</span>
                <span style={{ fontSize: 13, lineHeight: 1.5, color: '#115e59' }}>Verify your trusted email and test delivery whenever you want.</span>
              </div>

              <div style={{ display: 'flex', marginTop: 'auto', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: 12 }}>
                SIM details depend on Android and carrier access
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    },
  )
}
