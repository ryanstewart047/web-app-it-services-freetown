import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'SimGuard animated explainer: SIM card change alerts for Android'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '64px 76px',
          background: 'linear-gradient(135deg, #071a34 0%, #102d4c 70%, #0f766e 150%)',
          color: '#f8fafc',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div style={{ width: 700, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 42 }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 18,
                background: '#38d6c5',
                color: '#071a34',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 30,
                fontWeight: 900,
              }}
            >
              S
            </div>
            <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: 1 }}>SimGuard</span>
          </div>
          <div style={{ color: '#87e9dd', fontSize: 18, fontWeight: 700, letterSpacing: 2, marginBottom: 18 }}>
            ANIMATED EXPLAINER
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 54, lineHeight: 1.08, fontWeight: 800 }}>
            <span>SIM card change</span>
            <span>alerts, explained.</span>
          </div>
          <div style={{ display: 'flex', marginTop: 22, fontSize: 24, lineHeight: 1.4, color: '#cbd5e1' }}>
            See how SimGuard keeps you informed.
          </div>
          <div style={{ display: 'flex', marginTop: 48, fontSize: 17, color: '#94a3b8' }}>
            itservicesfreetown.com/simguard/video
          </div>
        </div>
        <div
          style={{
            width: 280,
            height: 280,
            borderRadius: 140,
            background: 'rgba(56,214,197,0.12)',
            border: '2px solid rgba(56,214,197,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 132,
              height: 132,
              borderRadius: 66,
              background: '#38d6c5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#071a34',
              fontSize: 66,
              fontWeight: 800,
              paddingLeft: 8,
            }}
          >
            ▶
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
