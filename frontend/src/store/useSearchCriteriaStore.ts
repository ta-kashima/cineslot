import { create } from 'zustand';
import type { Plan } from '../types';

export type PlanType = Plan['type'];

export interface SearchCriteria {
  availableMinutes: number;
  providerIds: number[];
  genreIds: number[];
  minRating: number;  // 0 = 指定なし、それ以外は TMDB の vote_average（0–10）
  yearFrom: number | undefined;
  yearTo: number | undefined;
  planTypes: PlanType[];
}

interface SearchCriteriaState {
  criteria: SearchCriteria;
  setTime: (hours: number, minutes: number) => void;
  setProviders: (ids: number[]) => void;
  setGenres: (ids: number[]) => void;
  setRating: (min: number) => void;
  setYearRange: (from: number | undefined, to: number | undefined) => void;
  setPlanTypes: (types: PlanType[]) => void;
  reset: () => void;
}

const ALL_PLAN_TYPES: PlanType[] = ['single', 'double', 'triple'];

const defaultCriteria: SearchCriteria = {
  availableMinutes: 0,
  providerIds: [],
  genreIds: [],
  minRating: 0,
  yearFrom: undefined,
  yearTo: undefined,
  planTypes: ALL_PLAN_TYPES,
};

export const useSearchCriteriaStore = create<SearchCriteriaState>((set) => ({
  criteria: defaultCriteria,
  setTime: (hours, minutes) =>
    set((s) => ({ criteria: { ...s.criteria, availableMinutes: hours * 60 + minutes } })),
  setProviders: (ids) => set((s) => ({ criteria: { ...s.criteria, providerIds: ids } })),
  setGenres: (ids) => set((s) => ({ criteria: { ...s.criteria, genreIds: ids } })),
  setRating: (min) => set((s) => ({ criteria: { ...s.criteria, minRating: min } })),
  setYearRange: (from, to) =>
    set((s) => ({ criteria: { ...s.criteria, yearFrom: from, yearTo: to } })),
  setPlanTypes: (types) => set((s) => ({ criteria: { ...s.criteria, planTypes: types } })),
  reset: () => set({ criteria: defaultCriteria }),
}));
