import { useState } from 'react';
import { useProviders } from '../../shared/hooks/useProviders';
import { useSearchCriteriaStore } from '../../store/useSearchCriteriaStore';
import { Spinner } from '../../shared/components/Spinner';
import { ErrorMessage } from '../../shared/components/ErrorMessage';

const MAJOR_PROVIDER_IDS = new Set([8, 9, 337, 15, 84, 350]);

export const ProviderSelector = () => {
  const { criteria, setProviders } = useSearchCriteriaStore();
  const { providers, loading, error } = useProviders();
  const [showOtherProviders, setShowOtherProviders] = useState(false);

  const majorProviders = providers.filter((p) => MAJOR_PROVIDER_IDS.has(p.provider_id));
  const otherProviders = providers.filter((p) => !MAJOR_PROVIDER_IDS.has(p.provider_id));

  const toggle = (id: number) => {
    setProviders(
      criteria.providerIds.includes(id)
        ? criteria.providerIds.filter((p) => p !== id)
        : [...criteria.providerIds, id],
    );
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-medium">配信サービス（1つ以上選択）</label>
      {error && <ErrorMessage message={error} />}
      {loading ? (
        <Spinner size="sm" />
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {majorProviders.map((p) => (
              <button
                key={p.provider_id}
                type="button"
                onClick={() => toggle(p.provider_id)}
                className={`rounded-full px-4 py-1 text-sm border transition-colors ${
                  criteria.providerIds.includes(p.provider_id)
                    ? 'bg-primary text-white border-primary'
                    : 'border-gray-300 text-gray-600 hover:border-primary'
                }`}
              >
                {p.provider_name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowOtherProviders((v) => !v)}
              className="rounded-full px-4 py-1 text-sm border border-gray-300 text-gray-600 hover:border-primary transition-colors"
            >
              その他 {showOtherProviders ? '▲' : '▼'}
            </button>
          </div>
          {showOtherProviders && (
            <div className="flex flex-wrap gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
              {otherProviders.map((p) => (
                <button
                  key={p.provider_id}
                  type="button"
                  onClick={() => toggle(p.provider_id)}
                  className={`rounded-full px-3 py-1 text-xs border transition-colors ${
                    criteria.providerIds.includes(p.provider_id)
                      ? 'bg-primary text-white border-primary'
                      : 'border-gray-300 text-gray-600 hover:border-primary'
                  }`}
                >
                  {p.provider_name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
