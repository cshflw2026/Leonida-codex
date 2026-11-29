import {create} from 'zustand';
import type {CollectibleSubtype} from '../data/codexData';
import type {LeonidaRegion, SecretCategory} from '../types/secret';
import {codexDb} from '../db/codexDb';
import i18n from '../i18n';

export type MainTab = 'atlas' | 'cheats' | 'mysteries' | 'more';
export type MoreSubTab = 'planner' | 'trophies' | 'daily' | 'settings';
export type FoundFilter = 'all' | 'unfound' | 'found' | 'favorites';

export interface MapJumpTarget {
  x: number;
  y: number;
  zoom: number;
  ts: number;
}

interface CodexState {
  activeTab: MainTab;
  moreSubTab: MoreSubTab;
  language: 'hr' | 'en';
  spoilerGuardEnabled: boolean;
  storyCompleted: boolean;
  revealedIds: Record<string, boolean>;

  // Atlas filters & map state
  atlasViewMode: 'map' | 'list';
  searchQuery: string;
  selectedCategories: SecretCategory[];
  collectibleSubtype: CollectibleSubtype;
  selectedRegions: LeonidaRegion[];
  nightOnlyFilter: boolean;
  foundFilter: FoundFilter;
  showRegionLabels: boolean;
  filtersOpen: boolean;
  selectedSecretId: string | null;

  // Interactive map extras
  mapJumpTarget: MapJumpTarget | null;
  plannerRouteIds: string[];
  newPinDraftCoords: {x: number; y: number} | null;
  selectedCustomPinId: string | null;

  // Actions
  setActiveTab: (tab: MainTab) => void;
  setMoreSubTab: (sub: MoreSubTab) => void;
  setLanguage: (lang: 'hr' | 'en') => void;
  setSpoilerGuardEnabled: (enabled: boolean) => void;
  setStoryCompleted: (completed: boolean) => void;
  revealItem: (id: string) => void;
  setAtlasViewMode: (mode: 'map' | 'list') => void;
  setSearchQuery: (query: string) => void;
  toggleCategory: (cat: SecretCategory) => void;
  setCategories: (cats: SecretCategory[]) => void;
  setCollectibleSubtype: (sub: CollectibleSubtype) => void;
  toggleRegion: (reg: LeonidaRegion) => void;
  setNightOnlyFilter: (val: boolean) => void;
  setFoundFilter: (val: FoundFilter) => void;
  setShowRegionLabels: (val: boolean) => void;
  setFiltersOpen: (open: boolean) => void;
  setSelectedSecretId: (id: string | null) => void;
  triggerMapJump: (x: number, y: number, zoom: number) => void;
  resetMapView: () => void;
  setPlannerRouteIds: (ids: string[]) => void;
  setNewPinDraftCoords: (coords: {x: number; y: number} | null) => void;
  setSelectedCustomPinId: (id: string | null) => void;
  resetAtlasFilters: () => void;
  hydratePreferences: () => Promise<void>;
}

export const ALL_CATEGORIES: SecretCategory[] = [
  'easter_egg',
  'ufo_supernatural',
  'unsolved_mystery',
  'collectible',
  'quest_stranger',
  'landmark_poi',
  'pawn_smash_grab',
  'safehouse',
  'stunt_jump',
  'shop_service',
  'vehicle_spawn',
];

export const useCodexStore = create<CodexState>((set, get) => ({
  activeTab: 'atlas',
  moreSubTab: 'planner',
  language: 'hr',
  spoilerGuardEnabled: true,
  storyCompleted: false,
  revealedIds: {},

  atlasViewMode: 'map',
  searchQuery: '',
  selectedCategories: [],
  collectibleSubtype: 'all',
  selectedRegions: [],
  nightOnlyFilter: false,
  foundFilter: 'all',
  showRegionLabels: true,
  filtersOpen: false,
  selectedSecretId: null,

  mapJumpTarget: null,
  plannerRouteIds: [],
  newPinDraftCoords: null,
  selectedCustomPinId: null,

  setActiveTab: (activeTab) => set({activeTab}),
  setMoreSubTab: (moreSubTab) => set({moreSubTab}),

  setLanguage: (language) => {
    void i18n.changeLanguage(language);
    document.documentElement.lang = language;
    void codexDb.preferences.put({key: 'language', value: language});
    set({language});
  },

  setSpoilerGuardEnabled: (spoilerGuardEnabled) => {
    void codexDb.preferences.put({key: 'spoilerGuardEnabled', value: spoilerGuardEnabled});
    set({spoilerGuardEnabled});
  },

  setStoryCompleted: (storyCompleted) => {
    void codexDb.preferences.put({key: 'storyCompleted', value: storyCompleted});
    set({storyCompleted});
  },

  revealItem: (id) =>
    set((state) => ({
      revealedIds: {...state.revealedIds, [id]: true},
    })),

  setAtlasViewMode: (atlasViewMode) => set({atlasViewMode}),
  setSearchQuery: (searchQuery) => set({searchQuery}),

  toggleCategory: (cat) => {
    const current = get().selectedCategories;
    const exists = current.includes(cat);
    set({
      selectedCategories: exists ? current.filter((c) => c !== cat) : [...current, cat],
    });
  },

  setCategories: (selectedCategories) => set({selectedCategories}),
  setCollectibleSubtype: (collectibleSubtype) => set({collectibleSubtype}),

  toggleRegion: (reg) => {
    const current = get().selectedRegions;
    const exists = current.includes(reg);
    set({
      selectedRegions: exists ? current.filter((r) => r !== reg) : [...current, reg],
    });
  },

  setNightOnlyFilter: (nightOnlyFilter) => set({nightOnlyFilter}),
  setFoundFilter: (foundFilter) => set({foundFilter}),
  setShowRegionLabels: (showRegionLabels) => set({showRegionLabels}),
  setFiltersOpen: (filtersOpen) => set({filtersOpen}),
  setSelectedSecretId: (selectedSecretId) => set({selectedSecretId}),

  triggerMapJump: (x, y, zoom) =>
    set({mapJumpTarget: {x, y, zoom, ts: Date.now()}}),

  resetMapView: () =>
    set({mapJumpTarget: {x: 8192, y: 8192, zoom: 2, ts: Date.now()}}),

  setPlannerRouteIds: (plannerRouteIds) => set({plannerRouteIds}),
  setNewPinDraftCoords: (newPinDraftCoords) => set({newPinDraftCoords}),
  setSelectedCustomPinId: (selectedCustomPinId) => set({selectedCustomPinId}),

  resetAtlasFilters: () =>
    set({
      searchQuery: '',
      selectedCategories: [],
      collectibleSubtype: 'all',
      selectedRegions: [],
      nightOnlyFilter: false,
      foundFilter: 'all',
    }),

  hydratePreferences: async () => {
    const prefs = await codexDb.preferences.toArray();
    const map = new Map(prefs.map((p) => [p.key, p.value]));
    const lang = map.get('language');
    const spoiler = map.get('spoilerGuardEnabled');
    const story = map.get('storyCompleted');

    const resolvedLang = lang === 'en' ? 'en' : 'hr';
    void i18n.changeLanguage(resolvedLang);
    document.documentElement.lang = resolvedLang;

    set({
      language: resolvedLang,
      spoilerGuardEnabled: typeof spoiler === 'boolean' ? spoiler : true,
      storyCompleted: typeof story === 'boolean' ? story : false,
    });
  },
}));
