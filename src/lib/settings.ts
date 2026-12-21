export type Settings = {
  motion: boolean; // moving background on/off
  saver: boolean; // battery saver: still image, no animation
  glass: 'auto' | 'on' | 'off'; // frosted blur behind cards ("auto" turns it off on slower laptops)
};

export const DEFAULTS: Settings = { motion: true, saver: false, glass: 'auto' };

export async function loadSettings(): Promise<Settings> {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...DEFAULTS, ...(settings ?? {}) };
}

export async function saveSettings(s: Settings) {
  await chrome.storage.local.set({ settings: s });
}

/** Rough check for low-end laptops, where blur over a moving background can stutter. */
export function isLowEnd(): boolean {
  const cores = navigator.hardwareConcurrency || 8;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
  return cores <= 4 || mem <= 4;
}

export const ACCENTS = ['#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#22d3ee', '#fb923c', '#f87171'];

export function accentFor(id: string, colors: Record<string, string>): string {
  if (colors[id]) return colors[id];
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ACCENTS[h % ACCENTS.length];
}
