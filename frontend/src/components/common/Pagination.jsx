import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ current, total, onPageChange }) {
  if (total <= 1) return null;

  const pages = [];
  const maxVisible = 5;
  let start = Math.max(1, current - Math.floor(maxVisible / 2));
  let end = Math.min(total, start + maxVisible - 1);

  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return (
    <div className="flex items-center justify-center space-x-1 mt-8">
      <button
        onClick={() => onPageChange(current - 1)}
        disabled={current === 1}
        className="px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-100
                   disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {start > 1 && (
        <>
          <button
            onClick={() => onPageChange(1)}
            className="px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-100 transition-colors"
          >
            1
          </button>
          {start > 2 && <span className="px-2 text-gray-400">...</span>}
        </>
      )}

      {pages.map((page) => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          className={`px-3 py-2 rounded-md text-sm transition-colors
            ${page === current
              ? 'bg-amber-warm text-white font-medium'
              : 'text-gray-600 hover:bg-gray-100'}`}
        >
          {page}
        </button>
      ))}

      {end < total && (
        <>
          {end < total - 1 && <span className="px-2 text-gray-400">...</span>}
          <button
            onClick={() => onPageChange(total)}
            className="px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-100 transition-colors"
          >
            {total}
          </button>
        </>
      )}

      <button
        onClick={() => onPageChange(current + 1)}
        disabled={current === total}
        className="px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-100
                   disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
