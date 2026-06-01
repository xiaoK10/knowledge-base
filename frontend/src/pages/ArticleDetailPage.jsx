import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getArticle, deleteArticle } from '../api/articles';
import ArticleMarkdown from '../components/article/ArticleMarkdown';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import ConfirmDialog from '../components/common/ConfirmDialog';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Eye,
  Clock,
  User,
  Tag,
  ChevronRight,
  Home,
} from 'lucide-react';

export default function ArticleDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isEmployee } = useAuth();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadArticle();
  }, [slug]);

  const loadArticle = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getArticle(slug);
      setArticle(res.data);
    } catch (err) {
      if (err.response?.status === 404) {
        setError('文章不存在或已被删除');
      } else {
        setError(err.response?.data?.detail || '加载文章失败');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await deleteArticle(slug);
      navigate('/articles', { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || '删除文章失败');
      setShowDeleteDialog(false);
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const canEdit = isEmployee && article && (
    user.role === 'admin' || (article.author && article.author.id === user.id)
  );

  if (loading) {
    return <LoadingSpinner text="正在加载文章..." />;
  }

  if (error && !article) {
    return (
      <div className="card text-center py-16">
        <div className="text-6xl mb-4 font-serif text-gray-300">404</div>
        <h2 className="text-xl font-serif text-gray-700 mb-2">文章未找到</h2>
        <p className="text-gray-500 mb-4">{error}</p>
        <Link to="/articles" className="btn-primary text-sm">
          返回文章列表
        </Link>
      </div>
    );
  }

  if (!article) return null;

  return (
    <div className="max-w-4xl mx-auto">
      {/* 面包屑 */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-amber-warm transition-colors flex items-center gap-1">
          <Home className="w-3.5 h-3.5" />
          首页
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/articles" className="hover:text-amber-warm transition-colors">
          文章列表
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gray-900 truncate max-w-[200px]">{article.title}</span>
      </nav>

      {/* 操作按钮 */}
      <div className="flex items-center justify-between mb-6">
        <Link
          to="/articles"
          className="btn-secondary text-sm !py-2 !px-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          返回
        </Link>
        {canEdit && (
          <div className="flex items-center gap-2">
            <Link
              to={`/articles/${article.slug}/edit`}
              className="btn-secondary text-sm !py-2 !px-4"
            >
              <Edit3 className="w-4 h-4 mr-1" />
              编辑
            </Link>
            <button
              onClick={() => setShowDeleteDialog(true)}
              className="inline-flex items-center justify-center px-4 py-2 rounded-md text-sm font-medium
                         text-red-600 bg-white border border-red-200 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              删除
            </button>
          </div>
        )}
      </div>

      {/* 文章内容 */}
      <article className="card">
        {/* 标题 */}
        <h1 className="text-3xl font-serif font-bold text-gray-900 mb-4 leading-tight">
          {article.title}
        </h1>

        {/* 元信息 */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-6 pb-6 border-b border-gray-100">
          <span className="flex items-center gap-1.5">
            <User className="w-4 h-4" />
            {article.author?.display_name || article.author?.username || '未知'}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            {formatDate(article.created_at)}
          </span>
          {article.category && (
            <span className="flex items-center gap-1.5 text-navy">
              <Tag className="w-4 h-4" />
              {article.category.name || article.category}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Eye className="w-4 h-4" />
            {article.view_count || 0} 次浏览
          </span>
          {article.status === 'draft' && (
            <span className="bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full text-xs font-medium">
              草稿
            </span>
          )}
          {article.is_public === false && (
            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs font-medium">
              仅内部
            </span>
          )}
        </div>

        {/* Markdown 内容 */}
        <ErrorAlert message={error} onDismiss={() => setError('')} />
        <ArticleMarkdown content={article.content} />
      </article>

      {/* 删除确认 */}
      <ConfirmDialog
        open={showDeleteDialog}
        title="删除文章"
        message={`确定要删除文章「${article.title}」吗？此操作不可撤销。`}
        confirmText="删除"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </div>
  );
}
