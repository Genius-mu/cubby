// Small inline stroke icons (no icon library, to keep Cubby tiny).
type P = { size?: number };
const svg = (size: number, children: preact.ComponentChildren, vb = '0 0 20 20') => (
  <svg width={size} height={size} viewBox={vb} aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    {children}
  </svg>
);

export const Logo = ({ size = 28 }: P) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <rect x="2" y="4" width="24" height="20" rx="7" fill="#fff" />
    <rect x="7" y="9" width="14" height="10" rx="3.5" fill="#1f2937" />
    <circle cx="14" cy="14" r="2" fill="#fbbf24" />
  </svg>
);
export const Plus = ({ size = 16 }: P) => svg(size, <path d="M10 4v12M4 10h12" />);
export const Search = ({ size = 18 }: P) => svg(size, <><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2 17 17" /></>);
export const Image = ({ size = 20 }: P) => svg(size, <><rect x="2.5" y="3.5" width="15" height="13" rx="3" /><path d="M3 14l4.5-4.5 3.5 3.5 2-2 4 4" /><circle cx="13.5" cy="7.5" r="1.2" /></>);
export const Sliders = ({ size = 20 }: P) => svg(size, <><path d="M3 6h8M15 6h2M3 14h2M9 14h8" /><circle cx="13" cy="6" r="2" /><circle cx="7" cy="14" r="2" /></>);
export const OpenAll = ({ size = 16 }: P) => svg(size, <path d="M11 4h5v5M16 4 9.5 10.5M13.5 12v4h-10V6H8" />);
export const Chevron = ({ size = 16 }: P) => svg(size, <path d="M5 8l5 5 5-5" />);
export const Dots = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><circle cx="4.5" cy="10" r="1.6" /><circle cx="10" cy="10" r="1.6" /><circle cx="15.5" cy="10" r="1.6" /></svg>
);
export const Pencil = ({ size = 14 }: P) => svg(size, <path d="M13.5 3.5l3 3L7 16H4v-3z" />);
export const Close = ({ size = 14 }: P) => svg(size, <path d="M5 5l10 10M15 5 5 15" />);
export const Play = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 2v10l8-5z" fill="currentColor" /></svg>
);
export const Pause = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="3" height="10" rx="1" fill="currentColor" /><rect x="8" y="2" width="3" height="10" rx="1" fill="currentColor" /></svg>
);
export const Cloud = ({ size = 16 }: P) => svg(size, <path d="M5.5 15.5h9a3.5 3.5 0 0 0 .5-7A5 5 0 0 0 5.2 8.3 3.6 3.6 0 0 0 5.5 15.5z" />);
export const Check = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#34d399" /><path d="M5 8.2l2 2 4-4.2" fill="none" stroke="#06281c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
);
