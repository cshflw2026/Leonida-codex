import type {SecretCategory} from '@/src/types';

export interface CategoryVisual {
  color: string;
  bg: string;
  labelHr: string;
  labelEn: string;
  svgPath: string;
}

export const CATEGORY_VISUALS: Record<SecretCategory, CategoryVisual> = {
  easter_egg: {
    color: '#FF2E88',
    bg: '#3B0A24',
    labelHr: 'Easter Eggovi',
    labelEn: 'Easter Eggs',
    svgPath:
      '<path d="M12 2.5C8.5 2.5 5.5 8 5.5 13.5a6.5 6.5 0 0 0 13 0C18.5 8 15.5 2.5 12 2.5Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.2 13.5c1.5-1.2 3 1.2 4.8 0s3.3-1.2 4.8 0" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  },
  ufo_supernatural: {
    color: '#7B2FF7',
    bg: '#1F0C42',
    labelHr: 'NLO i nadnaravno',
    labelEn: 'UFO & Supernatural',
    svgPath:
      '<ellipse cx="12" cy="13" rx="8" ry="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5a3.5 3.5 0 0 1 7 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 17.5l-1 3m4-2.5v3m3-3.5l1 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },
  unsolved_mystery: {
    color: '#FFD166',
    bg: '#382B09',
    labelHr: 'Neriješeni misteriji',
    labelEn: 'Unsolved Mysteries',
    svgPath:
      '<path d="M9.5 9a2.8 2.8 0 0 1 5.3 1.2c0 1.8-2.8 2.2-2.8 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.8" r="1.2" fill="currentColor"/>',
  },
  collectible: {
    color: '#19D3C5',
    bg: '#083331',
    labelHr: 'Kolekcionarstvo',
    labelEn: 'Collectibles',
    svgPath:
      '<path d="M6 4h12l3 5-9 11L3 9l3-5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 9h18M12 20L9 9l3-5 3 5-3 11Z" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  },
  pawn_smash_grab: {
    color: '#FF8A3D',
    bg: '#3B1B08',
    labelHr: 'Zalagaonice i sefovi',
    labelEn: 'Pawn, Safes & Shops',
    svgPath:
      '<rect x="4" y="6" width="16" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 6V4h8v2" stroke="currentColor" stroke-width="2"/>',
  },
  stunt_jump: {
    color: '#38BDF8',
    bg: '#0A293D',
    labelHr: 'Kaskaderski skokovi',
    labelEn: 'Stunt Jumps',
    svgPath:
      '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  },
  quest_stranger: {
    color: '#34D399',
    bg: '#093324',
    labelHr: 'Stranci i susreti',
    labelEn: 'Strangers & Encounters',
    svgPath:
      '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><polygon points="15.5,8.5 13.2,13.2 8.5,15.5 10.8,10.8" fill="currentColor"/>',
  },
  safehouse: {
    color: '#818CF8',
    bg: '#161B47',
    labelHr: 'Sigurne kuće',
    labelEn: 'Safehouses',
    svgPath:
      '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  },
  landmark_poi: {
    color: '#E2E8F0',
    bg: '#1E2433',
    labelHr: 'Znamenitosti i lokacije',
    labelEn: 'Landmarks & POIs',
    svgPath:
      '<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="11" r="2" fill="currentColor"/>',
  },
};

export function createCategoryPinHtml(
  category: SecretCategory,
  found: boolean,
  selected: boolean,
): string {
  const vis = CATEGORY_VISUALS[category];
  const ring = selected ? '#FFFFFF' : vis.color;
  const scale = selected ? 'transform: scale(1.22);' : '';
  const opacity = found ? 'opacity: 0.45;' : '';
  const checkDot = found
    ? `<span style="position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:9999px;background:#19D3C5;border:2px solid #0B0614;display:flex;align-items:center;justify-content:center;font-size:8px;color:#0B0614;font-weight:900;">✓</span>`
    : '';

  return `
    <div style="position:relative;width:30px;height:36px;${scale}${opacity}transition:transform 150ms ease;">
      <svg viewBox="0 0 30 36" width="30" height="36" style="display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.65));">
        <path d="M15 1C7.8 1 2 6.8 2 14c0 8.5 11.4 19.6 12.2 20.4a1.1 1.1 0 0 0 1.6 0C16.6 33.6 28 22.5 28 14 28 6.8 22.2 1 15 1Z" fill="${vis.bg}" stroke="${ring}" stroke-width="2.2"/>
      </svg>
      <div style="position:absolute;top:4px;left:5px;width:20px;height:20px;color:${vis.color};display:flex;align-items:center;justify-content:center;">
        <svg viewBox="0 0 24 24" width="15" height="15">${vis.svgPath}</svg>
      </div>
      ${checkDot}
    </div>
  `;
}

export function createClusterHtml(count: number): string {
  const size = count >= 1000 ? 48 : count >= 100 ? 42 : 36;
  const fontSize = count >= 1000 ? 12 : 13;
  return `
    <div style="width:${size}px;height:${size}px;border-radius:9999px;background:rgba(15,10,28,0.92);border:2.5px solid #F7F3FF;box-shadow:0 4px 14px rgba(0,0,0,0.65),0 0 0 2px rgba(255,46,136,0.38);display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:${fontSize}px;font-variant-numeric:tabular-nums;">
      ${count}
    </div>
  `;
}
