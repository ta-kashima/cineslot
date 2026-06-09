import { useState } from 'react';

const PRESET_OPTIONS = [
  { label: '30分', hours: 0, minutes: 30 },
  { label: '1時間', hours: 1, minutes: 0 },
  { label: '1時間30分', hours: 1, minutes: 30 },
  { label: '2時間', hours: 2, minutes: 0 },
  { label: '2時間30分', hours: 2, minutes: 30 },
  { label: '3時間', hours: 3, minutes: 0 },
  { label: '3時間30分', hours: 3, minutes: 30 },
  { label: '4時間', hours: 4, minutes: 0 },
  { label: '4時間30分', hours: 4, minutes: 30 },
  { label: '5時間', hours: 5, minutes: 0 },
  { label: '5時間30分', hours: 5, minutes: 30 },
  { label: '6時間', hours: 6, minutes: 0 },
];

interface Props {
  hours: number;
  minutes: number;
  onChange: (hours: number, minutes: number) => void;
}

export const TimeSelector = ({ hours, minutes, onChange }: Props) => {
  const [isCustomTime, setIsCustomTime] = useState(() => {
    if (hours === 0 && minutes === 0) return false;
    return !PRESET_OPTIONS.some((opt) => opt.hours === hours && opt.minutes === minutes);
  });

  const selectedIndex = PRESET_OPTIONS.findIndex(
    (opt) => opt.hours === hours && opt.minutes === minutes,
  );
  const selectValue = isCustomTime ? 'custom' : selectedIndex >= 0 ? String(selectedIndex) : '';

  const handlePresetChange = (value: string) => {
    if (value === 'custom') {
      setIsCustomTime(true);
      return;
    }
    setIsCustomTime(false);
    if (value === '') {
      onChange(0, 0);
      return;
    }
    const preset = PRESET_OPTIONS[Number(value)];
    onChange(preset.hours, preset.minutes);
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium">空き時間</label>
      <select
        value={selectValue}
        onChange={(e) => handlePresetChange(e.target.value)}
        className="w-full rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
      >
        <option value="">選択してください</option>
        {PRESET_OPTIONS.map((opt, i) => (
          <option key={i} value={i}>{opt.label}</option>
        ))}
        <option value="custom">カスタム</option>
      </select>

      {isCustomTime && (
        <div className="mt-3 flex items-center gap-4">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => onChange(Math.max(0, hours - 1), minutes)}
              className="w-8 h-8 rounded-full border border-gray-300 text-lg font-bold hover:bg-gray-100 flex items-center justify-center">−</button>
            <span className="w-12 text-center font-medium">{hours}時間</span>
            <button type="button" onClick={() => onChange(Math.min(12, hours + 1), minutes)}
              className="w-8 h-8 rounded-full border border-gray-300 text-lg font-bold hover:bg-gray-100 flex items-center justify-center">＋</button>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => onChange(hours, minutes === 0 ? 55 : minutes - 5)}
              className="w-8 h-8 rounded-full border border-gray-300 text-lg font-bold hover:bg-gray-100 flex items-center justify-center">−</button>
            <span className="w-10 text-center font-medium">{minutes}分</span>
            <button type="button" onClick={() => onChange(hours, minutes === 55 ? 0 : minutes + 5)}
              className="w-8 h-8 rounded-full border border-gray-300 text-lg font-bold hover:bg-gray-100 flex items-center justify-center">＋</button>
          </div>
        </div>
      )}
    </div>
  );
};
