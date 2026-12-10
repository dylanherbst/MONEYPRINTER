/** Inner-page background: soft breathing blooms plus slow glowing purple waves (decorative, CSS-animated). */
export function PageGlow() {
  return (
    <div className="cells-aurora" aria-hidden="true">
      <i /><i /><i /><i />
      <svg className="cells-waves" viewBox="0 0 2880 900" preserveAspectRatio="none">
        <defs>
          <linearGradient id="cw-a" x1="0" x2="1"><stop offset="0" style={{ stopColor: 'var(--wave-1)' }} /><stop offset=".5" style={{ stopColor: 'var(--wave-2)' }} /><stop offset="1" style={{ stopColor: 'var(--wave-1)' }} /></linearGradient>
          <linearGradient id="cw-b" x1="0" x2="1"><stop offset="0" style={{ stopColor: 'var(--wave-2)' }} /><stop offset=".5" style={{ stopColor: 'var(--wave-3)' }} /><stop offset="1" style={{ stopColor: 'var(--wave-2)' }} /></linearGradient>
        </defs>
        {/* Each path repeats every 1440 units, so sliding it by half its width loops seamlessly. */}
        <path className="cw cw-1" fill="url(#cw-a)" d="M0 560 C240 470 480 470 720 560 S1200 650 1440 560 S1920 470 2160 560 S2640 650 2880 560 V900 H0 Z" />
        <path className="cw cw-2" fill="url(#cw-b)" d="M0 640 C240 720 480 720 720 640 S1200 560 1440 640 S1920 720 2160 640 S2640 560 2880 640 V900 H0 Z" />
        <path className="cw cw-3" fill="none" stroke="url(#cw-a)" strokeWidth="6" d="M0 420 C240 350 480 350 720 420 S1200 490 1440 420 S1920 350 2160 420 S2640 490 2880 420" />
        <path className="cw cw-4" fill="none" stroke="url(#cw-b)" strokeWidth="3" d="M0 470 C240 540 480 540 720 470 S1200 400 1440 470 S1920 540 2160 470 S2640 400 2880 470" />
      </svg>
    </div>
  );
}
