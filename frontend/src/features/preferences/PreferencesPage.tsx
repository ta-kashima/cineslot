import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../lib/axios';
import { useGenres } from '../../shared/hooks/useGenres';
import { StarRating, starToWeight, weightToStar } from '../../shared/components/StarRating';
import { Spinner } from '../../shared/components/Spinner';
import { ErrorMessage } from '../../shared/components/ErrorMessage';

interface GenrePref {
  genreId: number;
  weight: number;
}

export const PreferencesPage = () => {
  const navigate = useNavigate();
  const { genres, loading: genresLoading } = useGenres();
  const [prefs, setPrefs] = useState<Map<number, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    apiClient
      .get<{ genres: GenrePref[] }>('/preferences')
      .then((res) => {
        const map = new Map(res.data.genres.map((g) => [g.genreId, g.weight]));
        setPrefs(map);
      })
      .catch(() => setError('嗜好設定の取得に失敗しました'))
      .finally(() => setLoading(false));
  }, []);

  const handleStarChange = (genreId: number, star: number) => {
    const weight = starToWeight(star);
    setPrefs((prev) => new Map(prev).set(genreId, weight));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const genresPayload = Array.from(prefs.entries())
        .map(([genreId, weight]) => ({ genreId, weight }));
      await apiClient.put('/preferences', { genres: genresPayload });
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2000);
    } catch {
      setError('保存に失敗しました。再試行してください');
    } finally {
      setSaving(false);
    }
  };

  if (loading || genresLoading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-lg p-6">
      <h1 className="mb-2 text-2xl font-bold">ジャンル嗜好設定</h1>
      <p className="mb-6 text-sm text-gray-500">
        各ジャンルへの好みを★1〜★5で設定してください。
        設定した嗜好はプランの提案順位に反映されます。
      </p>

      {error && <ErrorMessage message={error} />}

      <div className="space-y-3">
        {genres.map((genre) => {
          const weight = prefs.get(genre.id) ?? 0;
          const star = weightToStar(weight);
          return (
            <div
              key={genre.id}
              className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3"
            >
              <span className="text-sm font-medium">{genre.name}</span>
              <div className="flex items-center gap-2">
                <StarRating
                  value={star}
                  onChange={(s) => handleStarChange(genre.id, s)}
                />
                <span className="w-16 text-right text-xs text-gray-400">
                  {weight > 0 ? `+${weight}` : weight === 0 ? '普通' : weight}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 rounded-lg bg-primary py-2.5 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {saving ? '保存中...' : savedMsg ? '✓ 保存しました' : '保存する'}
        </button>
        <button
          onClick={() => navigate(-1)}
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm text-gray-600 transition-colors hover:bg-gray-50"
        >
          戻る
        </button>
      </div>

      <p className="mt-4 text-center text-xs text-gray-400">
        ★1=嫌い　★2=やや嫌い　★3=普通　★4=やや好き　★5=好き
      </p>
    </main>
  );
};
