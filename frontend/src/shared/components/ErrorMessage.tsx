interface Props {
  message: string;
  onRetry?: () => void;
}

export const ErrorMessage = ({ message, onRetry }: Props) => (
  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center">
    <p className="text-sm text-red-700">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="mt-2 text-sm font-medium text-red-600 underline hover:text-red-800"
      >
        再試行
      </button>
    )}
  </div>
);
