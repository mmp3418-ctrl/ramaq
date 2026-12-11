import { useBrandName } from '../../hooks/useBrandName'

/**
 * Pure React + CSS aesthetic composition for the compact arched hero frame.
 * No 3D libraries, canvases, meshes, or external images.
 */
export function HeroAccessoriesShowcase() {
  const { nameAr, nameEn } = useBrandName()

  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-art__aurora" />
      <div className="hero-art__sheen" />
      <div className="hero-art__ring hero-art__ring--outer" />
      <div className="hero-art__ring hero-art__ring--mid" />
      <div className="hero-art__ring hero-art__ring--inner" />
      <div className="hero-art__arc" />
      <div className="hero-art__glass">
        <p className="hero-art__mark">{nameAr}</p>
        <span className="hero-art__sep" />
        <p className="hero-art__en">{nameEn}</p>
      </div>
      <div className="hero-art__dot hero-art__dot--a" />
      <div className="hero-art__dot hero-art__dot--b" />
      <div className="hero-art__line" />

      <style>{`
        .hero-art {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          overflow: hidden;
          pointer-events: none;
        }

        .hero-art__aurora {
          position: absolute;
          inset: -10%;
          background:
            radial-gradient(circle at 32% 28%, var(--color-primary-soft), transparent 42%),
            radial-gradient(circle at 78% 62%, var(--color-gold-soft), transparent 46%),
            radial-gradient(circle at 50% 100%, var(--color-primary-glow), transparent 55%),
            linear-gradient(165deg, var(--color-surface-elevated), var(--color-primary-soft) 72%, var(--color-surface));
        }

        .hero-art__sheen {
          position: absolute;
          inset: 8% 12% auto;
          height: 38%;
          border-radius: 50%;
          background: linear-gradient(180deg, rgba(255,255,255,0.42), transparent);
          filter: blur(1px);
          opacity: 0.55;
        }

        [data-theme='dark'] .hero-art__sheen {
          background: linear-gradient(180deg, rgba(230,239,234,0.14), transparent);
          opacity: 0.45;
        }

        .hero-art__ring {
          position: absolute;
          border-radius: 50%;
          border: 1px solid transparent;
          box-shadow: inset 0 0 0 1px rgba(103, 140, 123, 0.18);
        }

        .hero-art__ring--outer {
          width: min(78%, 220px);
          aspect-ratio: 1;
          background:
            conic-gradient(from 210deg, transparent 0 18%, rgba(196,160,94,0.35) 22%, transparent 28% 55%, rgba(103,140,123,0.4) 60%, transparent 68% 100%);
          -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 10px), #000 calc(100% - 9px));
                  mask: radial-gradient(farthest-side, transparent calc(100% - 10px), #000 calc(100% - 9px));
          opacity: 0.85;
        }

        .hero-art__ring--mid {
          width: min(58%, 164px);
          aspect-ratio: 1;
          border: 1px solid rgba(103, 140, 123, 0.28);
          background: radial-gradient(circle at 40% 35%, rgba(255,255,255,0.18), transparent 60%);
        }

        [data-theme='dark'] .hero-art__ring--mid {
          border-color: rgba(127, 168, 148, 0.28);
          background: radial-gradient(circle at 40% 35%, rgba(230,239,234,0.08), transparent 60%);
        }

        .hero-art__ring--inner {
          width: min(34%, 96px);
          aspect-ratio: 1;
          border: 1px solid rgba(196, 160, 94, 0.45);
          background:
            radial-gradient(circle at 35% 30%, rgba(255,255,255,0.35), transparent 55%),
            linear-gradient(145deg, rgba(103,140,123,0.18), rgba(196,160,94,0.12));
          box-shadow: 0 10px 28px var(--color-primary-glow);
        }

        .hero-art__arc {
          position: absolute;
          top: 14%;
          width: min(62%, 176px);
          height: 28%;
          border: 1px solid rgba(103, 140, 123, 0.22);
          border-bottom: none;
          border-radius: 999px 999px 0 0;
        }

        .hero-art__glass {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.35rem;
          padding: 0.85rem 1rem;
          border-radius: 18px;
          background: color-mix(in srgb, var(--color-surface-elevated) 72%, transparent);
          border: 1px solid color-mix(in srgb, var(--color-border) 80%, transparent);
          box-shadow: var(--shadow-soft);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          min-width: 7.5rem;
        }

        .hero-art__mark {
          font-family: var(--font-display);
          font-size: 1.55rem;
          font-weight: 700;
          color: var(--color-primary-deeper);
          line-height: 1.2;
          letter-spacing: 0;
        }

        .hero-art__sep {
          width: 28px;
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--color-gold), transparent);
        }

        .hero-art__en {
          font-family: 'Cormorant Garamond', var(--font-display);
          font-size: 0.72rem;
          letter-spacing: 0.22em;
          text-transform: uppercase;
          color: var(--color-text-muted);
          font-weight: 600;
        }

        .hero-art__dot {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--color-gold);
          box-shadow: 0 0 10px rgba(196, 160, 94, 0.45);
        }

        .hero-art__dot--a { top: 22%; inset-inline-start: 18%; }
        .hero-art__dot--b { bottom: 24%; inset-inline-end: 20%; background: var(--color-primary); }

        .hero-art__line {
          position: absolute;
          bottom: 16%;
          width: min(48%, 130px);
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--color-border-strong), transparent);
        }
      `}</style>
    </div>
  )
}
