import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSearchCriteriaStore, type PlanType } from '../../store/useSearchCriteriaStore';
import { TimeSelector } from './TimeSelector';
import { ProviderSelector } from './ProviderSelector';
import { AdvancedFilters } from './AdvancedFilters';

const PLAN_TYPE_OPTIONS: { value: PlanType; label: string }[] = [
  { value: 'single', label: '1本' },
  { value: 'double', label: '2本' },
  { value: 'triple', label: '3本' },
];

export const SearchPage = () => {
  const navigate = useNavigate();
  const { criteria, setTime, setPlanTypes } = useSearchCriteriaStore();
  const [hours, setHours] = useState(() => Math.floor(criteria.availableMinutes / 60));
  const [minutes, setMinutes] = useState(() => criteria.availableMinutes % 60);

  const handleTimeChange = (h: number, m: number) => {
    setHours(h);
    setMinutes(m);
  };

  const togglePlanType = (type: PlanType) => {
    const current = criteria.planTypes;
    if (current.includes(type)) {
      if (current.length === 1) return; // 最低1つは選択必須
      setPlanTypes(current.filter((t) => t !== type));
    } else {
      setPlanTypes([...current, type]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalMinutes = hours * 60 + minutes;
    if (totalMinutes <= 0 || criteria.providerIds.length === 0) return;
    setTime(hours, minutes);
    const params = new URLSearchParams({
      minutes: String(totalMinutes),
      providers: criteria.providerIds.join(','),
    });
    if (criteria.genreIds.length > 0) params.set('genres', criteria.genreIds.join(','));
    if (criteria.minRating > 0) params.set('minRating', String(criteria.minRating));
    if (criteria.yearFrom) params.set('yearFrom', String(criteria.yearFrom));
    if (criteria.yearTo) params.set('yearTo', String(criteria.yearTo));
    if (criteria.planTypes.length < 3) params.set('planTypes', criteria.planTypes.join(','));
    navigate(`/plans?${params.toString()}`);
  };

  return (
    <main className="mx-auto max-w-lg p-6">
      <h1 className="mb-2 text-2xl font-bold text-primary">CineSlot</h1>
      <p className="mb-6 text-secondary text-sm">空き時間を入力して映画プランを探しましょう</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <TimeSelector hours={hours} minutes={minutes} onChange={handleTimeChange} />
        <ProviderSelector />
        <AdvancedFilters />

        <div>
          <p className="mb-2 text-sm font-medium">プラン種別</p>
          <div className="flex gap-2">
            {PLAN_TYPE_OPTIONS.map(({ value, label }) => {
              const selected = criteria.planTypes.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => togglePlanType(value)}
                  className={`flex-1 rounded-lg border py-2 text-sm font-medium transition-colors ${
                    selected
                      ? 'border-primary bg-primary text-white'
                      : 'border-gray-300 text-gray-600 hover:border-primary hover:text-primary'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={hours * 60 + minutes <= 0 || criteria.providerIds.length === 0}
          className="w-full rounded-lg bg-primary px-4 py-3 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-40"
        >
          プランを探す
        </button>
      </form>
    </main>
  );
};
