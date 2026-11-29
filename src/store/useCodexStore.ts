import {create} from 'zustand';
import {getPreference, setPreference} from '@/src/db/codexDb';
import i18n from '@/src/i18n';
import type {
  AppLanguage,
  LeonidaRegion,
  MainTab,
  MoreSubTab,
  SecretCategory,
  SecretStatus,
} from '@/src/types';

interface CodexStoreState {
  initialized: boolean;
  language: AppLanguage;
  activeTab: MainTab;
  activeMoreSubTab: MoreSubTab;
  spoilerGuardEnabled: boolean;
  revealedIds: Record<string, boolean>;
  storyCompleted: boolean;

  // Atlas & Map Filter State
  searchQuery: string;
  selectedCategories: SecretCategory[];
  selectedRegions: LeonidaRegion[];
  selectedStatuses: SecretStatus[];
  nightOnlyFilter: boolean;
  hideFoundFilter: boolean;
  activeSecretId: string | null;

  hydrate: () => Promise<void>;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  setActiveTab: (tab: MainTab) => void;
  setActiveMoreSubTab: (sub: MoreSubTab) => void;
  setSpoilerGuardEnabled: (enabled: boolean) => Promise<void>;
  revealItem: (id: string) => void;
  setStoryCompleted: (completed: boolean) => Promise<void>;
  setSearchQuery: (q: string) => void;
  toggleCategory: (cat: SecretCategory) => void;
  toggleRegion: (region: LeonidaRegion) => void;
  toggleStatus: (status: SecretStatus) => void;
  setNightOnlyFilter: (val: boolean) => void;
  setHideFoundFilter: (val: boolean) => void;
  resetMapFilters: () => void;
  setActiveSecretId: (id: string | null) => void;
}

export const useCodexStore = create<CodexStoreState>((set) => ({
  initialized: false,
  language: 'hr',
  activeTab: 'atlas',
  activeMoreSubTab: 'planner',
  spoilerGuardEnabled: true,
  revealedIds: {},
  storyCompleted: false,

  searchQuery: '',
  selectedCategories: [],
  selectedRegions: [],
  selectedStatuses: [],
  nightOnlyFilter: false,
  hideFoundFilter: false,
  activeSecretId: null,

  hydrate: async () => {
    const [language, spoilerGuardEnabled, storyCompleted] = await Promise.all([
      getPreference<AppLanguage>('language', 'hr'),
      getPreference<boolean>('spoilerGuardEnabled', true),
      getPreference<boolean>('storyCompleted', false),
    ]);
    await i18n.changeLanguage(language);
    document.documentElement.lang = language;
    set({
      initialized: true,
      language,
      spoilerGuardEnabled,
      storyCompleted,
    });
  },

  setLanguage: async (language) => {
    await setPreference('language', language);
    await i18n.changeLanguage(language);
    document.documentElement.lang = language;
    set({language});
  },

  setActiveTab: (activeTab) => set({activeTab}),
  setActiveMoreSubTab: (activeMoreSubTab) => set({activeMoreSubTab}),

  setSpoilerGuardEnabled: async (spoilerGuardEnabled) => {
    await setPreference('spoilerGuardEnabled', spoilerGuardEnabled);
    set({spoilerGuardEnabled});
  },

  revealItem: (id) =>
    set((state) => ({
      revealedIds: {...state.revealedIds, [id]: true},
    })),

  setStoryCompleted: async (storyCompleted) => {
    await setPreference('storyCompleted', storyCompleted);
    set({storyCompleted});
  },

  setSearchQuery: (searchQuery) => set({searchQuery}),

  toggleCategory: (cat) =>
    set((state) => ({
      selectedCategories: state.selectedCategories.includes(cat)
        ? state.selectedCategories.filter((c) => c !== cat)
        : [...state.selectedCategories, cat],
    })),

  toggleRegion: (region) =>
    set((state) => ({
      selectedRegions: state.selectedRegions.includes(region)
        ? state.selectedRegions.filter((r) => r !== region)
        : [...state.selectedRegions, region],
    })),

  toggleStatus: (status) =>
    set((state) => ({
      selectedStatuses: state.selectedStatuses.includes(status)
        ? state.selectedStatuses.filter((s) => s !== status)
        : [...state.selectedStatuses, status],
    })),

  setNightOnlyFilter: (nightOnlyFilter) => set({nightOnlyFilter}),
  setHideFoundFilter: (hideFoundFilter) => set({hideFoundFilter}),
  resetMapFilters: () =>
    set({
      searchQuery: '',
      selectedCategories: [],
      selectedRegions: [],
      selectedStatuses: [],
      nightOnlyFilter: false,
      hideFoundFilter: false,
    }),
  setActiveSecretId: (activeSecretId) => set({activeSecretId}),
}));
