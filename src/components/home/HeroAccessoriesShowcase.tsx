/**
 * Compact CSS 3D ring + watch showcase for the arched hero frame.
 * Pure CSS/SVG — no external assets, GPU-friendly transforms.
 */
export function HeroAccessoriesShowcase() {
  return (
    <div className="acc-stage" aria-hidden="true">
      <div className="acc-orbit">
        <div className="acc-ring">
          <span className="acc-ring__band" />
          <span className="acc-ring__inner" />
          <span className="acc-ring__stone" />
          <span className="acc-ring__shine" />
        </div>

        <div className="acc-watch">
          <span className="acc-watch__strap acc-watch__strap--top" />
          <span className="acc-watch__case">
            <span className="acc-watch__bezel" />
            <span className="acc-watch__dial">
              <span className="acc-watch__mark m12" />
              <span className="acc-watch__mark m3" />
              <span className="acc-watch__mark m6" />
              <span className="acc-watch__mark m9" />
              <span className="acc-watch__hand acc-watch__hand--hour" />
              <span className="acc-watch__hand acc-watch__hand--min" />
              <span className="acc-watch__hub" />
            </span>
          </span>
          <span className="acc-watch__strap acc-watch__strap--bot" />
        </div>
      </div>

      <div className="acc-floor" />

      <style>{`
        .acc-stage {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          perspective: 900px;
          perspective-origin: 50% 42%;
          overflow: hidden;
          pointer-events: none;
        }

        .acc-orbit {
          position: relative;
          width: min(58%, 210px);
          height: min(58%, 210px);
          transform-style: preserve-3d;
          animation: acc-float 5.5s ease-in-out infinite;
        }

        .acc-ring,
        .acc-watch {
          position: absolute;
          transform-style: preserve-3d;
          will-change: transform;
        }

        /* —— Ring —— */
        .acc-ring {
          inset-inline-start: 4%;
          top: 18%;
          width: 78px;
          height: 78px;
          animation: acc-ring-spin 9s linear infinite;
        }

        .acc-ring__band {
          position: absolute;
          inset: 8%;
          border-radius: 50%;
          background: conic-gradient(
            from 210deg,
            #F6E7C1,
            #C4A05E,
            #8A6E35,
            #E8D19A,
            #678C7B,
            #C4A05E,
            #F6E7C1
          );
          box-shadow:
            inset 0 1px 2px rgba(255,255,255,0.55),
            0 10px 18px rgba(18, 36, 29, 0.22);
        }

        .acc-ring__band::after {
          content: '';
          position: absolute;
          inset: 18%;
          border-radius: 50%;
          background: radial-gradient(circle at 40% 30%, var(--color-surface-elevated), var(--color-primary-soft));
          box-shadow: inset 0 0 0 1px rgba(103, 140, 123, 0.2);
        }

        .acc-ring__inner {
          position: absolute;
          inset: 30%;
          border-radius: 50%;
          border: 1.5px solid rgba(196, 160, 94, 0.45);
          background: radial-gradient(circle at 35% 30%, rgba(255,255,255,0.28), transparent 60%);
          transform: translateZ(6px);
        }

        .acc-ring__stone {
          position: absolute;
          top: 6%;
          inset-inline-start: 50%;
          width: 16px;
          height: 16px;
          margin-inline-start: -8px;
          border-radius: 40% 40% 45% 45%;
          background:
            radial-gradient(circle at 35% 28%, #FFFFFF, #DCE8E2 35%, #7FA894 72%, #4F7061);
          box-shadow:
            0 0 10px rgba(127, 168, 148, 0.55),
            inset 0 -2px 4px rgba(53, 88, 74, 0.35);
          transform: translateZ(14px);
        }

        .acc-ring__shine {
          position: absolute;
          inset: 18% 22% auto auto;
          width: 18%;
          height: 28%;
          border-radius: 50%;
          background: linear-gradient(180deg, rgba(255,255,255,0.85), transparent);
          transform: rotate(-28deg) translateZ(12px);
          opacity: 0.7;
        }

        /* —— Watch —— */
        .acc-watch {
          inset-inline-end: 0;
          top: 28%;
          width: 92px;
          height: 128px;
          display: flex;
          flex-direction: column;
          align-items: center;
          animation: acc-watch-tilt 7s ease-in-out infinite;
        }

        .acc-watch__strap {
          width: 28px;
          height: 26px;
          background: linear-gradient(90deg, #3A5348, #678C7B 45%, #2A3E35);
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12);
        }
        .acc-watch__strap--top {
          border-radius: 6px 6px 0 0;
          background: linear-gradient(180deg, #7FA894, #4F7061);
        }
        .acc-watch__strap--bot {
          border-radius: 0 0 6px 6px;
          height: 30px;
          background: linear-gradient(180deg, #4F7061, #2A3E35);
        }

        .acc-watch__case {
          position: relative;
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: linear-gradient(145deg, #F4E6C4, #C4A05E 42%, #8F7340 78%, #EAD7A8);
          box-shadow:
            0 12px 22px rgba(18, 36, 29, 0.28),
            inset 0 1px 2px rgba(255,255,255,0.7);
          display: grid;
          place-items: center;
          transform: translateZ(10px);
        }

        .acc-watch__bezel {
          position: absolute;
          inset: 5px;
          border-radius: 50%;
          border: 2px solid rgba(53, 88, 74, 0.35);
          background: linear-gradient(160deg, rgba(255,255,255,0.35), transparent 55%);
        }

        .acc-watch__dial {
          position: relative;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background:
            radial-gradient(circle at 35% 30%, #FFFFFF, #EEF4F1 55%, #DCE8E2);
          box-shadow: inset 0 0 0 1px rgba(103, 140, 123, 0.25);
          overflow: hidden;
        }

        [data-theme='dark'] .acc-watch__dial {
          background:
            radial-gradient(circle at 35% 30%, #2A3E35, #1B2621 60%, #151E1A);
        }

        .acc-watch__mark {
          position: absolute;
          background: #C4A05E;
          border-radius: 1px;
        }
        .acc-watch__mark.m12 { top: 4px; left: 50%; width: 2px; height: 7px; margin-left: -1px; }
        .acc-watch__mark.m6 { bottom: 4px; left: 50%; width: 2px; height: 7px; margin-left: -1px; }
        .acc-watch__mark.m3 { right: 4px; top: 50%; width: 7px; height: 2px; margin-top: -1px; }
        .acc-watch__mark.m9 { left: 4px; top: 50%; width: 7px; height: 2px; margin-top: -1px; }

        .acc-watch__hand {
          position: absolute;
          left: 50%;
          bottom: 50%;
          transform-origin: 50% 100%;
          background: linear-gradient(180deg, #35584A, #12241D);
          border-radius: 2px;
        }
        [data-theme='dark'] .acc-watch__hand {
          background: linear-gradient(180deg, #E6EFEA, #7FA894);
        }
        .acc-watch__hand--hour {
          width: 2.5px;
          height: 14px;
          margin-left: -1.25px;
          animation: acc-hour 48s linear infinite;
        }
        .acc-watch__hand--min {
          width: 2px;
          height: 18px;
          margin-left: -1px;
          animation: acc-min 12s linear infinite;
        }
        .acc-watch__hub {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 5px;
          height: 5px;
          margin: -2.5px 0 0 -2.5px;
          border-radius: 50%;
          background: #C4A05E;
          box-shadow: 0 0 0 1px rgba(255,255,255,0.35);
        }

        .acc-floor {
          position: absolute;
          inset-inline: 18%;
          bottom: 14%;
          height: 18%;
          border-radius: 50%;
          background: radial-gradient(ellipse at center, var(--color-primary-glow), transparent 70%);
          filter: blur(2px);
          animation: acc-shadow 5.5s ease-in-out infinite;
        }

        @keyframes acc-float {
          0%, 100% { transform: translateY(0) rotateX(8deg) rotateY(-12deg); }
          50% { transform: translateY(-10px) rotateX(12deg) rotateY(10deg); }
        }
        @keyframes acc-ring-spin {
          from { transform: rotateX(62deg) rotateZ(0deg) translateZ(8px); }
          to { transform: rotateX(62deg) rotateZ(360deg) translateZ(8px); }
        }
        @keyframes acc-watch-tilt {
          0%, 100% { transform: rotateY(-18deg) rotateX(6deg) translateZ(4px); }
          50% { transform: rotateY(16deg) rotateX(10deg) translateZ(10px); }
        }
        @keyframes acc-hour {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes acc-min {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes acc-shadow {
          0%, 100% { opacity: 0.55; transform: scaleX(1); }
          50% { opacity: 0.35; transform: scaleX(0.88); }
        }

        @media (max-width: 430px) {
          .acc-orbit { width: min(64%, 180px); height: min(64%, 180px); }
          .acc-ring { width: 64px; height: 64px; }
          .acc-watch { width: 78px; height: 112px; }
          .acc-watch__case { width: 62px; height: 62px; }
          .acc-watch__dial { width: 42px; height: 42px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .acc-orbit,
          .acc-ring,
          .acc-watch,
          .acc-watch__hand--hour,
          .acc-watch__hand--min,
          .acc-floor {
            animation: none !important;
          }
          .acc-orbit { transform: translateY(0) rotateX(8deg) rotateY(-8deg); }
          .acc-ring { transform: rotateX(62deg) rotateZ(25deg) translateZ(8px); }
          .acc-watch { transform: rotateY(-12deg) rotateX(6deg); }
        }
      `}</style>
    </div>
  )
}
