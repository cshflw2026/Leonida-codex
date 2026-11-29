import fs from 'fs';
import path from 'path';
import type {LeonidaRegion, Secret, SecretCategory} from '../src/types/secret.ts';

const USER_AGENT = 'GTA-VI-Codex-Personal-Offline-Builder/1.0';
const BASE_DATA_URL = 'https://jeanropke.github.io/GTAVIMap/data/gtavi';
const RETRIEVED_AT = '2026-11-29';
const MAP_SIZE = 16384;
const W_LEFT = -15872;
const W_TOP = 13312;
const W_SIZE = 24576;

export function gameToPixel(gx: number, gy: number): {x: number; y: number} {
  const x = Math.round(((gx - W_LEFT) / W_SIZE) * MAP_SIZE * 10) / 10;
  const y = Math.round(((W_TOP - gy) / W_SIZE) * MAP_SIZE * 10) / 10;
  return {x, y};
}

export function inferRegion(gx: number, gy: number): LeonidaRegion {
  if (gy < -4900 && gx > -5500) return 'leonida_keys';
  if (gy < -2400 && gx <= -1500 && gx >= -6200) return 'grassrivers';
  if (gy > 5400 && gx > -5500 && gx < 1000) return 'mount_kalaga';
  if (gx < -5200 && gy > 1000 && gy < 5200) return 'port_gellhorn';
  if (gx < -4500 && gy >= 5200) return 'kelly_county';
  if (gx > -1900 && gy > -2400 && gy < 2500) return 'vice_city';
  if (gx >= -4200 && gx <= -1800 && gy > 2200 && gy <= 5400) return 'ambrosia';
  if (gx > -2500 && gy >= 2500) return 'leonard_county';
  if (gx < -4200 && gy < -2200) return 'mariana_county';
  return 'vice_dale_county';
}

interface RawGroup {
  key: string;
  group?: string;
  markers?: Array<{
    key: string;
    i18nKey?: string;
    title?: string;
    x: number;
    y: number;
    minZoom?: number;
    maxZoom?: number;
    importance?: string;
  }>;
}

async function fetchJson<T>(file: string): Promise<T> {
  const res = await fetch(`${BASE_DATA_URL}/${file}`, {
    headers: {'User-Agent': USER_AGENT},
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${file}`);
  return (await res.json()) as T;
}

function formatKeyTitle(raw: string): string {
  return raw
    .replace(/^native_/, '')
    .replace(/^location_ltd_/, '')
    .replace(/^cards_/, 'Card: ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function main() {
  const [
    regionsRaw,
    easterEggsRaw,
    flamingosRaw,
    stuntJumpsRaw,
    watchesRaw,
    muralsRaw,
    doubloonsRaw,
    cardsRaw,
    establishmentsRaw,
    safesRaw,
    compoundsRaw,
    baseJumpsRaw,
    encountersRaw,
  ] = await Promise.all([
    fetchJson<RawGroup[]>('regions.json'),
    fetchJson<RawGroup[]>('native-easter-eggs.json'),
    fetchJson<RawGroup[]>('native-cocaine-flamingos.json'),
    fetchJson<RawGroup[]>('native-stunt-jumps.json'),
    fetchJson<RawGroup[]>('native-luxury-watches.json'),
    fetchJson<RawGroup[]>('native-1010-murals.json'),
    fetchJson<RawGroup[]>('native-doubloons.json'),
    fetchJson<RawGroup[]>('native-collectible-cards.json'),
    fetchJson<RawGroup[]>('native-establishments.json'),
    fetchJson<RawGroup[]>('native-safes-vehicles.json'),
    fetchJson<RawGroup[]>('native-criminal-compounds.json'),
    fetchJson<RawGroup[]>('native-base-jumps.json'),
    fetchJson<RawGroup[]>('native-random-encounters.json'),
  ]);

  // 1. Export map region labels
  const districtMarkers = regionsRaw[0]?.markers ?? [];
  const regionsOut = districtMarkers
    .filter((m) => m.title)
    .map((m) => {
      const px = gameToPixel(m.x, m.y);
      return {
        key: m.key,
        title: m.title as string,
        x: px.x,
        y: px.y,
        minZoom: Math.max(0, (m.minZoom ?? 8) - 8),
        maxZoom: m.maxZoom !== undefined ? Math.max(0, m.maxZoom - 8) : 6,
        importance: m.importance ?? 'local',
      };
    });

  // Lookup helper for native easter egg exact coordinates
  const eeMarkers = new Map<string, {x: number; y: number}>();
  for (const grp of easterEggsRaw) {
    for (const m of grp.markers ?? []) {
      eeMarkers.set(m.key, gameToPixel(m.x, m.y));
    }
  }

  const secrets: Secret[] = [];

  // 2. Curated flagship secrets & mysteries (cross-verified from multiple 2026 sources)
  const curated: Secret[] = [
    {
      id: 'secret-skunk-ape',
      title: {
        hr: 'Skunk Ape (Bigfoot iz Grassriversa)',
        en: 'Skunk Ape (Grassrivers Bigfoot)',
      },
      summary: {
        hr: 'U močvarama kod jezera Cottonmouth (Gullet Marsh) noću možeš uočiti Skunk Apea kako jede strvinu uz cestu. Praćenje traga vodi do drvenih totema prekrivenih sporama i pokreće misiju sa strancem Kirkom.',
        en: 'In the swamps around Cottonmouth Lake (Gullet Marsh) at night, spot the Skunk Ape feeding on a carcass roadside. Following it to spore-covered effigies starts the stranger mission with Kirk.',
      },
      region: 'grassrivers',
      category: 'quest_stranger',
      status: 'confirmed',
      timeWindow: {
        hr: 'Preporučeno noću',
        en: 'Best encountered at night',
        nightOnly: true,
        startHour: 21,
        endHour: 5,
      },
      reward: {
        hr: 'Otključavanje lanca misija stranca (Kirk)',
        en: 'Unlocks Kirk stranger mission strand',
      },
      estimatedMinutes: 25,
      spoilerLevel: 1,
      coords: eeMarkers.get('native_skunk_ape_mystery_cottonmouth')
        ? {...eeMarkers.get('native_skunk_ape_mystery_cottonmouth')!, approximate: false}
        : {...gameToPixel(-4007.9, -3500.4), approximate: false},
      sources: [
        {name: 'GTABase', url: 'https://www.gtabase.com/gta-6/map', retrievedAt: RETRIEVED_AT},
        {name: 'JeanRopke GTAVIMap', url: 'https://jeanropke.github.io/GTAVIMap/', retrievedAt: RETRIEVED_AT},
        {name: 'Red Bull Gaming', url: 'https://www.redbull.com/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'high',
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-ufo-gellhorn',
      title: {
        hr: 'Susret s NLO-om i otmica (Port Gellhorn / Kelly County)',
        en: 'UFO Abduction Encounter (Port Gellhorn / Kelly County)',
      },
      summary: {
        hr: 'Nakon 02:00 ujutro pronađi napušteni automobil koji bljeska svjetlima; tragovi u šumu vode do NLO zrake koja otima ženu i zatim nakratko otima i tebe. Budiš se nekoliko dana kasnije i dobivaš skriveni trofej.',
        en: 'After 02:00 AM, visit the flashing roadside car; a trail leads into the woods where a UFO beams up a woman and briefly abducts you, waking days later with a hidden trophy.',
      },
      region: 'port_gellhorn',
      category: 'ufo_supernatural',
      status: 'confirmed',
      timeWindow: {
        hr: 'Samo noću (nakon 02:00)',
        en: 'Night only (after 02:00 AM)',
        nightOnly: true,
        startHour: 2,
        endHour: 5,
      },
      reward: {
        hr: 'Skriveni trofej "The Truth Is Out There"',
        en: 'Hidden Trophy "The Truth Is Out There"',
      },
      estimatedMinutes: 20,
      spoilerLevel: 2,
      coords: eeMarkers.get('native_ufo_abduction_gellhorn')
        ? {...eeMarkers.get('native_ufo_abduction_gellhorn')!, approximate: false}
        : {...gameToPixel(-6146.6, 1235.2), approximate: false},
      sources: [
        {name: 'JeanRopke GTAVIMap', url: 'https://jeanropke.github.io/GTAVIMap/', retrievedAt: RETRIEVED_AT},
        {name: 'Leonidaverse', url: 'https://leonidaverse.com/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'high',
      conflicts: [
        {
          field: 'region',
          claimA: 'East of Port Gellhorn trigger marker',
          sourceA: 'JeanRopke GTAVIMap',
          claimB: 'Kelly County northwest of Starlet Motel',
          sourceB: 'Leonidaverse',
        },
      ],
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-tv-tower-nest',
      title: {
        hr: 'Doslovno Uskršnje jaje u gnijezdu na TV tornju',
        en: 'Literal Easter-Egg Nest Atop TV Radio Tower',
      },
      summary: {
        hr: 'Penjanje ljestvama na najviši TV/radio toranj južno od Vice Cityja (South Vice-Dale County, sjeverno od Hamleta) traje 6–7 minuta. Na vrhu se nalazi ptičje gnijezdo s oslikanim jajima — bacanje s vrha punim zamahom pokreće tajnu animaciju.',
        en: 'Climbing the tallest radio/TV tower in South Vice-Dale County (north of Hamlet) takes 6–7 minutes. A bird nest at the summit holds painted Easter eggs; throwing one at full charge triggers a hidden cutscene.',
      },
      region: 'vice_dale_county',
      category: 'easter_egg',
      status: 'confirmed',
      timeWindow: {hr: 'Bilo kada', en: 'Anytime', nightOnly: false},
      reward: {
        hr: 'Tajna kamera i kolekcionarska karta na srednjoj platformi',
        en: 'Secret cutscene & collectible card on mid-platform',
      },
      estimatedMinutes: 15,
      spoilerLevel: 0,
      coords: {...gameToPixel(-1850, -3200), approximate: true},
      sources: [
        {name: 'Red Bull Gaming', url: 'https://www.redbull.com/', retrievedAt: RETRIEVED_AT},
        {name: 'GFinity Esports', url: 'https://www.gfinityesports.com/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'medium',
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-cool-dog-jetski',
      title: {
        hr: 'Cool Dog na jet skiju (Gambit Bay)',
        en: 'Cool Dog on a Jet Ski (Gambit Bay)',
      },
      summary: {
        hr: 'Isplovi u duboko otvoreno more kod Gambit Baya u Leonida Keysu, skoči iz čamca i pričekaj. Pas na jet skiju dolazi te "spasiti" i odvesti na tajni otok pun pasa gdje iskopa novčanik s novcem.',
        en: 'Head into deep open water near Gambit Bay in the Leonida Keys, jump out of your boat, and wait. A dog pulls up on a jet ski to rescue you and takes you to a secret dog island with a cash wallet.',
      },
      region: 'offshore',
      category: 'easter_egg',
      status: 'confirmed',
      timeWindow: {hr: 'Bilo kada', en: 'Anytime', nightOnly: false},
      reward: {
        hr: 'Novčanik pun gotovine na skrivenom otoku',
        en: 'Cash-filled wallet on hidden island',
      },
      estimatedMinutes: 15,
      spoilerLevel: 0,
      coords: {...gameToPixel(-1300, -5600), approximate: true},
      sources: [
        {name: 'Red Bull Gaming', url: 'https://www.redbull.com/', retrievedAt: RETRIEVED_AT},
        {name: 'WelcomeToLeonida', url: 'https://welcometoleonida.net/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'medium',
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-dexter-apartment',
      title: {
        hr: 'Dexterov krov i brod "Slice of Life" (Trinity Apartments)',
        en: 'Dexter Apartment Roof & "Slice of Life" Boat',
      },
      summary: {
        hr: 'Na Washington Islandu (Vice Beach) nalazi se zgrada Trinity Apartments s plavim vratima. Na krovu se nalazi oprema (noževi, rukavice, šprice, vreće), a na obližnjem doku usidren je brod nalik na Slice of Life.',
        en: 'On Washington Island in Vice Beach, Trinity Apartments mirrors Dexter Morgan’s building. Climb to the roof for the kill-kit props (knives, gloves, syringes, bags) and check the nearby dock for the Slice of Life boat.',
      },
      region: 'vice_city',
      category: 'easter_egg',
      status: 'confirmed',
      timeWindow: {hr: 'Bilo kada', en: 'Anytime', nightOnly: false},
      reward: {hr: 'Vizualni hommage seriji Dexter', en: 'Dexter TV series homage'},
      estimatedMinutes: 10,
      spoilerLevel: 0,
      coords: {...gameToPixel(120, -550), approximate: true},
      sources: [
        {name: 'IGN', url: 'https://www.ign.com/maps/gta-6/leonida', retrievedAt: RETRIEVED_AT},
        {name: 'Rock Paper Shotgun', url: 'https://www.rockpapershotgun.com/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'high',
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-michaels-boat',
      title: {
        hr: 'Michaelov brod iz GTA V (Key Lento)',
        en: "Michael De Santa's Boat (Key Lento)",
      },
      summary: {
        hr: 'U blizini Jasonove sigurne kuće u Key Lentu (Leonida Keys) usidrena je jahta koja odgovara Michaelovom ukradenom brodu iz GTA V. Zumiranje GPS ekrana na palubi prikazuje kartu Los Santosa.',
        en: 'Moored near Jason’s safehouse in Key Lento (Leonida Keys) sits a yacht matching Michael De Santa’s stolen boat from GTA V. Zooming into its cockpit GPS displays a map of Los Santos.',
      },
      region: 'leonida_keys',
      category: 'easter_egg',
      status: 'confirmed',
      timeWindow: {hr: 'Bilo kada', en: 'Anytime', nightOnly: false},
      reward: {hr: 'GTA V nostalgija / Los Santos GPS karta', en: 'GTA V callback / Los Santos GPS map'},
      estimatedMinutes: 10,
      spoilerLevel: 0,
      coords: {...gameToPixel(-2480, -5680), approximate: true},
      sources: [
        {name: 'MMOCulture', url: 'https://mmoculture.com/', retrievedAt: RETRIEVED_AT},
        {name: 'WelcomeToLeonida', url: 'https://welcometoleonida.net/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'medium',
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-kalaga-meteorite',
      title: {
        hr: 'Komad meteorita na Mount Kalagi',
        en: 'Meteorite Chunk on Mount Kalaga',
      },
      summary: {
        hr: 'Kolekcionarski komad meteorita skriven u Nacionalnom parku Mount Kalaga. Lakše ga je uočiti noću jer dijelovi meteorita emitiraju suptilan sjaj.',
        en: 'A collectible Meteorite Chunk hidden in Mount Kalaga National Park. Much easier to spot at night because the meteorite fragments glow faintly.',
      },
      region: 'mount_kalaga',
      category: 'collectible',
      status: 'confirmed',
      timeWindow: {
        hr: 'Bilo kada (lakše uočljivo noću)',
        en: 'Anytime (glows at night)',
        nightOnly: false,
      },
      reward: {hr: 'Kolekcionarski meteorit (može se prodati u zalagaonici)', en: 'Collectible Meteorite (sellable at pawn shops)'},
      estimatedMinutes: 20,
      spoilerLevel: 0,
      coords: {...gameToPixel(-3650, 7450), approximate: true},
      sources: [
        {name: 'MMOCulture', url: 'https://mmoculture.com/', retrievedAt: RETRIEVED_AT},
        {name: 'The Big Lead', url: 'https://www.thebiglead.com/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'medium',
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-grassrivers-bunker',
      title: {
        hr: 'Zapečaćeni bunker u Grassriversu (Big Pine)',
        en: 'Sealed Grassrivers Bunker (Big Pine)',
      },
      summary: {
        hr: 'Duboko u šumama i močvarama Grassriversa nalaze se podzemni bunkeri predsjednika Joea Russoa sa skrivenim tipkovnicama na stablima (npr. kod 085355 = OBSESS). Pun opseg zapečaćenih odaja još se istražuje.',
        en: 'Deep in Grassrivers lie hidden underground Presidential Bunkers with keypad panels on nearby trees (code 085355 = OBSESS opens restricted chambers). Deeper sealed bunker lore remains under active investigation.',
      },
      region: 'grassrivers',
      category: 'unsolved_mystery',
      status: 'unsolved',
      timeWindow: {hr: 'Bilo kada (ponesi svjetiljku)', en: 'Anytime (flashlight needed)', nightOnly: false},
      reward: {
        hr: 'Cold War 556 puška i pristup tenku Hauners Ridgway',
        en: 'Cold War 556 rifle & Hauners Ridgway Tank access',
      },
      estimatedMinutes: 35,
      spoilerLevel: 1,
      coords: eeMarkers.get('native_presidential_bunkers_big_pine')
        ? {...eeMarkers.get('native_presidential_bunkers_big_pine')!, approximate: false}
        : {...gameToPixel(-5644.2, -1604.5), approximate: false},
      sources: [
        {name: 'JeanRopke GTAVIMap', url: 'https://jeanropke.github.io/GTAVIMap/', retrievedAt: RETRIEVED_AT},
        {name: 'Beebom', url: 'https://beebom.com/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'medium',
      conflicts: [
        {
          field: 'status',
          claimA: 'Outer keypad 085355 opens weapons/tank chamber',
          sourceA: 'Beebom',
          claimB: 'Deeper sealed bunker doors & conspiracy links remain unsolved',
          sourceB: 'Community Mystery Hunters',
        },
      ],
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-manifest-horse-statue',
      title: {
        hr: 'Kip konja u Manifest Canyonu (Spomenik nadmoći Leonide)',
        en: 'Manifest Canyon Horse Statue (Leonidan Supremacy Monument)',
      },
      summary: {
        hr: 'Spomenik iz 1982. s četiri konja oko stupa i globusa u Manifest Canyonu (Kelly County). Približavanje pokreće vibraciju kontrolera i audio signale slične Morseovoj abecedi — zajednica ga povezuje s kamenim krugovima na Mount Kalagi.',
        en: 'A 1982 plinth with four horses surrounding a globe pillar in Manifest Canyon (Kelly County). Approaching triggers intense controller vibration and Morse-like beeps linked by sleuths to stone circles on Mount Kalaga. Still unsolved.',
      },
      region: 'kelly_county',
      category: 'unsolved_mystery',
      status: 'unsolved',
      timeWindow: {hr: 'Bilo kada', en: 'Anytime', nightOnly: false},
      reward: {hr: 'WAiNK skulptura · Neriješena meta-zagonetka', en: 'WAiNK Sculpture · Unsolved meta-mystery'},
      estimatedMinutes: 20,
      spoilerLevel: 1,
      coords: {...gameToPixel(-5820, 3420), approximate: true},
      sources: [
        {name: 'Red Bull Gaming', url: 'https://www.redbull.com/', retrievedAt: RETRIEVED_AT},
        {name: 'HeistAtlas', url: 'https://heistatlas.com/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'high',
      lastVerified: RETRIEVED_AT,
    },
    {
      id: 'secret-vc-2002-portal',
      title: {
        hr: 'Portal u Vice City 2002 (12 LPL trafostanica i Reaktor 2)',
        en: '2002 Vice City Portal (12 LPL Substations & Reactor 2)',
      },
      summary: {
        hr: 'Započni na radio tornju Badger R&D u Key Lentu, zatim aktiviraj svih 12 LPL trafostanica ispravnim redoslijedom (šifra LIFEISPASSINGMEBY) bez smrti ili brze vožnje. Od 19:00 do 06:00 u Reaktoru 2 kod Hamleta otvara se ljubičasti portal u PS2 Malibu Club!',
        en: 'Flip the switch at Badger R&D Tower in Key Lento, activate all 12 LPL substations in order (LIFEISPASSINGMEBY cipher) without dying/fast-traveling, then enter Reactor 2 east of Hamlet between 19:00 and 06:00 to visit the 2002 Malibu Club!',
      },
      region: 'vice_dale_county',
      category: 'ufo_supernatural',
      status: 'confirmed',
      timeWindow: {
        hr: 'Samo noću (19:00 – 06:00 za ulaz u Reaktor 2)',
        en: 'Night only (19:00 – 06:00 at Reactor 2)',
        nightOnly: true,
        startHour: 19,
        endHour: 6,
      },
      reward: {
        hr: 'Havajska košulja Tommyja Vercettija + motocikl Malibu Zombie Bobber',
        en: "Tommy Vercetti's Hawaiian Shirt + Western Malibu Zombie Bobber",
      },
      estimatedMinutes: 60,
      spoilerLevel: 2,
      coords: eeMarkers.get('native_vice_city_portal_reactor')
        ? {...eeMarkers.get('native_vice_city_portal_reactor')!, approximate: false}
        : {...gameToPixel(-1584.6, -3592.2), approximate: false},
      sources: [
        {name: 'IGN', url: 'https://www.ign.com/maps/gta-6/leonida', retrievedAt: RETRIEVED_AT},
        {name: 'JeanRopke GTAVIMap', url: 'https://jeanropke.github.io/GTAVIMap/', retrievedAt: RETRIEVED_AT},
        {name: 'Push Square', url: 'https://www.pushsquare.com/', retrievedAt: RETRIEVED_AT},
      ],
      confidence: 'high',
      lastVerified: RETRIEVED_AT,
    },
  ];
  secrets.push(...curated);

  // 3. Import remaining native easter eggs (12 substations, Arthur Morgan hat, Ghost Cat, Moreau, Freddie Bunker, Crab Station, Marbelle)
  const skipKeys = new Set([
    'native_skunk_ape_mystery_cottonmouth',
    'native_ufo_abduction_gellhorn',
    'native_presidential_bunkers_big_pine',
    'native_vice_city_portal_reactor',
  ]);
  for (const grp of easterEggsRaw) {
    for (const m of grp.markers ?? []) {
      if (skipKeys.has(m.key)) continue;
      const px = gameToPixel(m.x, m.y);
      const nice = formatKeyTitle(m.key);
      secrets.push({
        id: `ee-${m.key}`,
        title: {hr: nice, en: nice},
        summary: {
          hr: `Potvrđena točka iz skupine tajni (${formatKeyTitle(grp.key)}).`,
          en: `Verified easter-egg location from ${formatKeyTitle(grp.key)}.`,
        },
        region: inferRegion(m.x, m.y),
        category: grp.key.includes('ufo') ? 'ufo_supernatural' : 'easter_egg',
        status: 'confirmed',
        timeWindow: {hr: 'Bilo kada', en: 'Anytime', nightOnly: false},
        reward: null,
        spoilerLevel: 1,
        coords: {x: px.x, y: px.y, approximate: false},
        sources: [{name: 'JeanRopke GTAVIMap', url: 'https://jeanropke.github.io/GTAVIMap/', retrievedAt: RETRIEVED_AT}],
        confidence: 'high',
        lastVerified: RETRIEVED_AT,
      });
    }
  }

  // 4. Helper to ingest dense open-world markers for GTABase/IGN-style full interactive map
  function ingestGroup(
    groups: RawGroup[],
    category: SecretCategory,
    prefix: string,
    titleHrFn: (grpKey: string, idx: number, i18n?: string) => string,
    titleEnFn: (grpKey: string, idx: number, i18n?: string) => string,
    summaryHr: string,
    summaryEn: string,
    maxPerGroup = 1000,
  ) {
    let idx = 0;
    for (const grp of groups) {
      for (const m of (grp.markers ?? []).slice(0, maxPerGroup)) {
        idx++;
        const px = gameToPixel(m.x, m.y);
        secrets.push({
          id: `${prefix}-${m.key}`,
          title: {
            hr: titleHrFn(grp.key, idx, m.i18nKey),
            en: titleEnFn(grp.key, idx, m.i18nKey),
          },
          summary: {hr: summaryHr, en: summaryEn},
          region: inferRegion(m.x, m.y),
          category,
          status: 'confirmed',
          timeWindow: {hr: 'Bilo kada', en: 'Anytime', nightOnly: false},
          reward: null,
          spoilerLevel: 0,
          coords: {x: px.x, y: px.y, approximate: false},
          sources: [{name: 'JeanRopke GTAVIMap', url: 'https://jeanropke.github.io/GTAVIMap/', retrievedAt: RETRIEVED_AT}],
          confidence: 'high',
          lastVerified: RETRIEVED_AT,
        });
      }
    }
  }

  ingestGroup(
    flamingosRaw,
    'collectible',
    'col',
    (_g, i) => `Ružičasti flamingo #${i}`,
    (_g, i) => `Cocaine Flamingo #${i}`,
    'Kolekcionarski kip ružičastog flaminga u Leonidi.',
    'Collectible Cocaine Flamingo statue in Leonida.',
  );

  ingestGroup(
    stuntJumpsRaw,
    'stunt_jump',
    'sj',
    (_g, i) => `Kaskaderski skok #${i}`,
    (_g, i) => `Stunt Jump #${i}`,
    'Službeni kaskaderski skok za 100% dovršetak i otključavanje šifri.',
    'Official Stunt Jump counting toward 100% completion and cheat unlocks.',
  );

  ingestGroup(
    watchesRaw,
    'collectible',
    'watch',
    (_g, i) => `Luksuzni sat #${i}`,
    (_g, i) => `Luxury Watch #${i}`,
    'Rijedak kolekcionarski luksuzni sat.',
    'Rare collectible Luxury Watch.',
  );

  ingestGroup(
    muralsRaw,
    'collectible',
    'mural',
    (_g, i) => `1010 Mural #${i}`,
    (_g, i) => `1010 Mural #${i}`,
    'Umjetnički 1010 mural u Leonidi.',
    '1010 street mural collectible in Leonida.',
  );

  ingestGroup(
    doubloonsRaw,
    'collectible',
    'dbl',
    (_g, i) => `Zlatni dublon #${i}`,
    (_g, i) => `Doubloon #${i}`,
    'Kolekcionarski dublon koji se može prodati u zalagaonici ili čuvati za kolekciju.',
    'Collectible Doubloon sellable at pawn shops or tracked for collection.',
  );

  ingestGroup(
    cardsRaw,
    'collectible',
    'card',
    (g, i) => `Kolekcionarska karta (${formatKeyTitle(g)}) #${i}`,
    (g, i) => `${formatKeyTitle(g)} #${i}`,
    'Kolekcionarska karta iz Leonide.',
    'Collectible trading card in Leonida.',
  );

  ingestGroup(
    establishmentsRaw,
    'pawn_smash_grab',
    'est',
    (g, i, i18n) => `${formatKeyTitle(i18n || g)} #${i}`,
    (g, i, i18n) => `${formatKeyTitle(i18n || g)} #${i}`,
    'Trgovina, zalagaonica ili servisna lokacija u Leonidi.',
    'Store, gun shop, pawn shop, or service establishment in Leonida.',
  );

  // Include keypad safes (up to 150) & base jumps & criminal compounds & random encounters (up to 120)
  const safesOnly = safesRaw.filter((g) => g.key === 'native_keypad_safes');
  ingestGroup(
    safesOnly,
    'pawn_smash_grab',
    'safe',
    (_g, i) => `Sef s tipkovnicom #${i}`,
    (_g, i) => `Keypad Safe #${i}`,
    'Zaključani sef s tipkovnicom i plijenom.',
    'Locked keypad safe containing cash and loot.',
    180,
  );

  ingestGroup(
    baseJumpsRaw,
    'stunt_jump',
    'bj',
    (_g, i) => `Base Jump skok #${i}`,
    (_g, i) => `Base Jump #${i}`,
    'Visinski skok padobranom (Base Jump).',
    'High-altitude parachute Base Jump.',
  );

  ingestGroup(
    compoundsRaw,
    'landmark_poi',
    'cmp',
    (_g, i) => `Kriminalni kompleks #${i}`,
    (_g, i) => `Criminal Compound #${i}`,
    'Označeni neprijateljski / kriminalni kompleks na karti Leonide.',
    'Marked criminal compound POI in Leonida.',
  );

  ingestGroup(
    encountersRaw,
    'quest_stranger',
    'enc',
    (g, i) => `Slučajni susret (${formatKeyTitle(g)}) #${i}`,
    (g, i) => `Random Encounter (${formatKeyTitle(g)}) #${i}`,
    'Dinamični svjetski susret u Leonidi.',
    'Dynamic world random encounter in Leonida.',
    10,
  );

  const dataDir = path.resolve(import.meta.dirname, '..', 'data');
  fs.mkdirSync(dataDir, {recursive: true});
  fs.writeFileSync(path.join(dataDir, 'secrets.json'), JSON.stringify(secrets, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'regions.json'), JSON.stringify(regionsOut, null, 2), 'utf8');

  console.log(`Wrote ${secrets.length} secrets to data/secrets.json and ${regionsOut.length} regions to data/regions.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
