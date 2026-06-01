import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getArticles } from '../api/articles';
import { getCategories } from '../api/categories';
import ArticleCard from '../components/article/ArticleCard';
import Pagination from '../components/common/Pagination';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import { Search, Filter, SlidersHorizontal, FileText } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';

export default function ArticleListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ current: 1, total: 0, pageSize: 12 });

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    sort: searchParams.get('sort') || 'created_at',
    order: searchParams.get('order') || 'desc',
    search: searchParams.get('search') || '',
  });

  const debouncedSearch = useDebounce(filters.search, 300);

  useEffect(() => {
    getCategories()
      .then((res) => setCategories(res.data?.categories || res.data || []))
      .catch(console.error);
  }, []);

  const loadArticles = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.current,
        limit: pagination.pageSize,
        sort: filters.sort,
        order: filters.order,
      };
      if (filters.category) params.category = filters.category;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await getArticles(params);
      const data = res.data;
      if (Array.isArray(data)) {
        setArticles(data);
        setPagination((prev) => ({ ...prev, total: 1 }));
      } else {
        setArticles(data.items || []);
        setPagination((prev) => ({
          ...prev,
          total: data.total_pages || Math.ceil((data.total || 0) / prev.pageSize) || 1,
        }));
      }
    } catch (err) {
      setError(err.response?.data?.detail || '加载文章列表失败');
    } finally {
      setLoading(false);
    }
  }, [pagination.current, pagination.pageSize, filters.sort, filters.order, filters.category, debouncedSearch]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, current: 1 }));
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-bold text-gray-900">文章列表</h1>
        <p className="text-sm text-gray-500 mt-1">浏览知识库中的所有文章</p>
      </div>

      {/* 筛选栏 */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* 搜索 */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="搜索文章标题..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 text-sm
                         focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
            />
          </div>

          {/* 分类筛选 */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="pl-10 pr-8 py-2 rounded-lg border border-gray-300 text-sm
                         focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm
                         appearance-none bg-white"
            >
              <option value="">全部分类</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug || cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* 排序 */}
          <div className="relative">
            <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={`${filters.sort}_${filters.order}`}
              onChange={(e) => {
                const [sort, order] = e.target.value.split('_');
                updateFilter('sort', sort);
                updateFilter('order', order);
              }}
              className="pl-10 pr-8 py-2 rounded-lg border border-gray-300 text-sm
                         focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm
                         appearance-none bg-white"
            >
              <option value="created_at_desc">最新发布</option>
              <option value="created_at_asc">最早发布</option>
              <option value="title_asc">标题 (A-Z)</option>
              <option value="title_desc">标题 (Z-A)</option>
              <option value="view_count_desc">最多浏览</option>
            </select>
          </div>
        </div>
      </div>

      {/* 错误提示 */}
      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {/* 文章列表 */}
      {loading ? (
        <LoadingSpinner />
      ) : articles.length === 0 ? (
        <div className="card text-center py-16">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-lg">暂无文章</p>
          <p className="text-gray-400 text-sm mt-1">换个关键词或筛选条件试试</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>

          <Pagination
            current={pagination.current}
            total={pagination.total}
            onPageChange={(page) => setPagination((prev) => ({ ...prev, current: page }))}
          />
        </>
      )}
    </div>
  );
}
