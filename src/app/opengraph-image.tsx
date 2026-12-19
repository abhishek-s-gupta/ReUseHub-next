import { ImageResponse } from 'next/og';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';
export const alt = 'ReUseHub — Reuse everything on campus';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#F1ECE2',
          color: '#16130F',
          padding: '64px 72px',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '9999px',
                backgroundColor: '#FF5A2C',
              }}
            />
            <span style={{ fontSize: '34px', fontWeight: 800, letterSpacing: '-0.04em' }}>
              reusehub
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              padding: '10px 22px',
              borderRadius: '9999px',
              backgroundColor: '#F4D35E',
              color: '#16130F',
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Digital Empowerment for All
          </div>
        </div>

        {/* Center headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              fontSize: '96px',
              fontWeight: 800,
              lineHeight: 0.94,
              letterSpacing: '-0.045em',
              color: '#16130F',
            }}
          >
            <span>Reuse everything</span>
            <span style={{ color: '#FF5A2C' }}>.</span>
          </div>
          <div style={{ fontSize: '30px', color: '#675F54', lineHeight: 1.35 }}>
            Campus-only platform for lab kits, books, tools, and project materials — every handover
            recorded.
          </div>
        </div>

        {/* Bottom accent bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              display: 'flex',
              padding: '14px 28px',
              borderRadius: '9999px',
              backgroundColor: '#0F3D36',
              color: '#FAF7F0',
              fontSize: '20px',
              fontWeight: 700,
            }}
          >
            List / Discover / Request / Hand over
          </div>
          <div
            style={{
              display: 'flex',
              padding: '14px 28px',
              borderRadius: '9999px',
              backgroundColor: '#FAF7F0',
              border: '2px solid #E2DACA',
              color: '#16130F',
              fontSize: '20px',
              fontWeight: 600,
            }}
          >
            Campus verified
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
