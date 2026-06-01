import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getArticles } from '../api/articles';
import { getCategories } from '../api/categories';
import ArticleCard from '../components/article/ArticleCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  BookOpen,
  PlusCircle,
  Tags,
  Users,
  TrendingUp,
  ChevronRight,
  FileText,
} from 'lucide-react';

const ROLE_GREETINGS = {
  admin: '管理员',
  employee: '编辑者',
  viewer: '读者',
};

export default function HomePage() {
  const { user, isEmployee, isAdmin } = useAuth();
  const [latestArticles, setLatestArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getArticles({ limit: 6, sort: 'created_at', order: 'desc' }),
      getCategories(),
    ])
      .then(([articlesRes, categoriesRes]) => {
        setLatestArticles(articlesRes.data?.items || articlesRes.data || []);
        setCategories(categoriesRes.data?.categories || categoriesRes.data || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const shortcuts = [
    {
      icon: BookOpen,
      label: '浏览文章',
      description: '查看全部知识库文章',
      to: '/articles',
      show: true,
    },
    {
      icon: PlusCircle,
      label: '创建文章',
      description: '撰写一篇新文章',
      to: '/articles/new',
      show: isEmployee,
    },
    {
      icon: Tags,
      label: '管理分类',
      description: '管理文章分类目录',
      to: '/categories',
      show: isEmployee,
    },
    {
      icon: Users,
      label: '用户管理',
      description: '管理系统用户账号',
      to: '/users',
      show: isAdmin,
    },
  ];

  if (loading) {
    return <LoadingSpinner text="正在加载首页..." />;
  }

  return (
    <div className="space-y-8">
      {/* 欢迎区域 */}
      <div className="card border-l-4 border-l-amber-warm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-serif font-bold text-gray-900">
              欢迎回来，{user?.display_name || user?.username}
            </h1>
            <p className="text-gray-500 mt-1">
              你的角色：{ROLE_GREETINGS[user?.role] || user?.role} · 祝你工作愉快
            </p>
          </div>
          <div className="hidden sm:block">
            <div className="w-14 h-14 rounded-full bg-navy flex items-center justify-center">
              <BookOpen className="w-7 h-7 text-amber-warm" />
            </div>
          </div>
        </div>
      </div>

      {/* 快捷入口 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {shortcuts
          .filter((s) => s.show)
          .map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <Link
                key={shortcut.to}
                to={shortcut.to}
                className="card hover:shadow-lg hover:border-amber-warm/20 transition-all duration-300 group flex items-start gap-4"
              >
                <div className="p-3 rounded-lg bg-amber-warm/10 group-hover:bg-amber-warm/20 transition-colors">
                  <Icon className="w-5 h-5 text-amber-warm" />
                </div>
                <div>
                  <h3 className="font-serif font-semibold text-gray-900 group-hover:text-amber-warm transition-colors">
                    {shortcut.label}
                  </h3>
                  <p className="text-sm text-gray-500 mt-0.5">{shortcut.description}</p>
                </div>
              </Link>
            );
          })}
      </div>

      {/* 最新文章 */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-serif font-bold text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-warm" />
            最新文章
          </h2>
          <Link
            to="/articles"
            className="text-sm text-amber-warm hover:text-[#c49a3f] transition-colors flex items-center gap-1"
          >
            查看全部
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {latestArticles.length === 0 ? (
          <div className="card text-center py-12">
            <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">暂无文章</p>
            {isEmployee && (
              <Link
                to="/articles/new"
                className="inline-block mt-3 text-sm text-amber-warm hover:underline"
              >
                撰写第一篇文章
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {latestArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}
      </div>

      {/* 热门分类 */}
      {categories.length > 0 && (
        <div>
          <h2 className="text-xl font-serif font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Tags className="w-5 h-5 text-amber-warm" />
            分类概览
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                to={`/articles?category=${cat.slug || cat.id}`}
                className="card py-4 px-4 text-center hover:border-amber-warm/30
                           hover:shadow-lg transition-all duration-300 group"
              >
                <h3 className="font-serif font-semibold text-gray-900 text-sm
                               group-hover:text-amber-warm transition-colors truncate">
                  {cat.name}
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  {cat.article_count ?? 0} 篇文章
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
