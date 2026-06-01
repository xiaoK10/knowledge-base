import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { search } from '../api/search';
import ArticleCard from '../components/article/ArticleCard';
import Pagination from '../components/common/Pagination';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import { Search, SearchX } from 'lucide-react';

export default function SearchResultPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ current: 1, total: 1, pageSize: 12 });

  const [searchInput, setSearchInput] = useState(query);

  const doSearch = useCallback(async (q, page = 1) => {
    if (!q.trim()) return;

    try {
      setLoading(true);
      setError('');
      const res = await search(q.trim(), { page, limit: pagination.pageSize });
      const data = res.data;
      if (Array.isArray(data)) {
        setResults(data);
        setTotal(data.length);
        setPagination((prev) => ({ ...prev, current: 1, total: 1 }));
      } else {
        setResults(data.items || []);
        setTotal(data.total || 0);
        setPagination((prev) => ({
          ...prev,
          current: page,
          total: data.total_pages || Math.ceil((data.total || 0) / prev.pageSize) || 1,
        }));
      }
    } catch (err) {
      setError(err.response?.data?.detail || '搜索失败');
    } finally {
      setLoading(false);
    }
  }, [pagination.pageSize]);

  useEffect(() => {
    if (query) {
      setSearchInput(query);
      doSearch(query);
    }
  }, [query]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchParams({ q: searchInput.trim() });
    }
  };

  const handlePageChange = (page) => {
    if (query) {
      doSearch(query, page);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-serif font-bold text-gray-900">搜索文章</h1>
        <p className="text-sm text-gray-500 mt-1">在知识库中搜索相关内容</p>
      </div>

      {/* 搜索框 */}
      <div className="card">
        <form onSubmit={handleSearch}>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="输入关键词搜索文章..."
              className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-300 text-base
                         focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 btn-primary text-sm !py-2 !px-4"
            >
              搜索
            </button>
          </div>
        </form>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {/* 搜索结果 */}
      {query ? (
        loading ? (
          <LoadingSpinner text="正在搜索..." />
        ) : results.length === 0 ? (
          <div className="card text-center py-16">
            <SearchX className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-lg font-serif text-gray-700 mb-1">未找到相关结果</h3>
            <p className="text-gray-500 text-sm">
              没有找到与「{query}」相关的文章，换个关键词试试
            </p>
          </div>
        ) : (
          <>
            <div className="text-sm text-gray-500">
              找到 <span className="font-semibold text-gray-900">{total}</span> 篇与「
              <span className="text-amber-warm">{query}</span>」相关的文章
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>

            <Pagination
              current={pagination.current}
              total={pagination.total}
              onPageChange={handlePageChange}
            />
          </>
        )
      ) : (
        <div className="card text-center py-16">
          <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">输入关键词开始搜索</p>
        </div>
      )}
    </div>
  );
}
