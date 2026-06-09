interface Props {
  value: number; // 1–5（readonly 時は 0.5 刻みの小数も可）
  onChange?: (value: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'lg'; // sm=text-base / lg=text-xl（デフォルト）
}

// 半星表示：左半分だけ黄色にするオーバーレイで実現
const HalfStar = () => (
  <span className="relative inline-block text-gray-300">
    ★
    <span className="absolute inset-0 w-1/2 overflow-hidden text-yellow-400">★</span>
  </span>
);

export const StarRating = ({ value, onChange, readonly = false, size = 'lg' }: Props) => {
  const readonlySize = size === 'sm' ? 'text-base' : 'text-xl';
  return (
    <div className="flex">
      {[1, 2, 3, 4, 5].map((star) => {
        if (readonly) {
          const fill = value >= star ? 'full' : value >= star - 0.5 ? 'half' : 'empty';
          return (
            <span key={star} className={`${readonlySize} leading-none`}>
              {fill === 'full' && <span className="text-yellow-400">★</span>}
              {fill === 'half' && <HalfStar />}
              {fill === 'empty' && <span className="text-gray-300">★</span>}
            </span>
          );
        }
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            className={`text-2xl transition-colors ${
              star <= value ? 'text-yellow-400' : 'text-gray-300'
            } cursor-pointer hover:text-yellow-300`}
            aria-label={`★${star}`}
          >
            ★
          </button>
        );
      })}
    </div>
  );
};

// ★1〜★5 → weight -2〜+2 の変換（DB 保存値として使用）
export const starToWeight = (star: number): number => {
  const map: Record<number, number> = { 1: -2, 2: -1, 3: 0, 4: 1, 5: 2 };
  return map[star] ?? 0;
};

// weight -2〜+2 → ★1〜★5 の逆変換
export const weightToStar = (weight: number): number => {
  const map: Record<number, number> = { [-2]: 1, [-1]: 2, 0: 3, 1: 4, 2: 5 };
  return map[weight] ?? 3;
};
