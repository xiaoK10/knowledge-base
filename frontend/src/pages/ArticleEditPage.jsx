import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getArticle, createArticle, updateArticle } from '../api/articles';
import { getCategories } from '../api/categories';
import ArticleEditor from '../components/article/ArticleEditor';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import { Save, ArrowLeft, Eye, EyeOff, FileText } from 'lucide-react';

export default function ArticleEditPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(slug);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState([]);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    content: '',
    category_id: '',
    is_public: true,
    status: 'draft',
  });

  useEffect(() => {
    getCategories()
      .then((res) => setCategories(res.data?.categories || res.data || []))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (isEditing && slug) {
      loadArticle();
    }
  }, [slug]);

  const loadArticle = async () => {
    try {
      setLoading(true);
      const res = await getArticle(slug);
      const article = res.data;
      setForm({
        title: article.title || '',
        slug: article.slug || '',
        content: article.content || '',
        category_id: article.category_id || article.category?.id || '',
        is_public: article.is_public !== false,
        status: article.status || 'draft',
      });
    } catch (err) {
      setError(err.response?.data?.detail || '加载文章失败');
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = useCallback((title) => {
    return title
      .toLowerCase()
      .replace(/[^\w\u4e00-\u9fff]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 100);
  }, []);

  const handleTitleChange = (value) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: isEditing ? prev.slug : generateSlug(value),
    }));
  };

  const handleSubmit = async (status) => {
    setError('');

    if (!form.title.trim()) {
      setError('请输入文章标题');
      return;
    }
    if (!form.slug.trim()) {
      setError('请设置文章 Slug');
      return;
    }
    if (!form.content.trim()) {
      setError('请输入文章内容');
      return;
    }

    const data = {
      ...form,
      status,
    };

    try {
      setSaving(true);
      let result;
      if (isEditing) {
        result = await updateArticle(slug, data);
      } else {
        result = await createArticle(data);
      }
      const newSlug = result.data?.slug || form.slug;
      navigate(`/articles/${newSlug}`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || '保存文章失败');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="正在加载编辑器..." />;
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* 页头 */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-serif font-bold text-gray-900">
            {isEditing ? '编辑文章' : '新建文章'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isEditing ? '修改文章内容与属性' : '撰写一篇全新的知识库文章'}
          </p>
        </div>
        <button onClick={() => navigate(-1)} className="btn-secondary text-sm !py-2 !px-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          返回
        </button>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="flex flex-col lg:flex-row gap-6">
        {/* 主编辑区 */}
        <div className="flex-1 space-y-6">
          {/* 标题和 Slug */}
          <div className="card space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                文章标题
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="输入文章标题..."
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-lg font-serif
                           focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Slug（URL 标识）
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                placeholder="article-slug"
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-mono
                           focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
              />
            </div>
          </div>

          {/* Markdown 编辑器 */}
          <div className="card !p-0 overflow-hidden">
            <ArticleEditor
              value={form.content}
              onChange={(value) => setForm((prev) => ({ ...prev, content: value || '' }))}
            />
          </div>
        </div>

        {/* 右侧面板 */}
        <div className="w-full lg:w-72 space-y-4">
          {/* 发布设置 */}
          <div className="card">
            <h3 className="font-serif font-semibold text-gray-900 mb-4">发布设置</h3>

            <div className="space-y-4">
              {/* 分类 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  所属分类
                </label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm((prev) => ({ ...prev, category_id: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm
                             focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
                >
                  <option value="">无分类</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 公开开关 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">可见性</label>
                <button
                  onClick={() => setForm((prev) => ({ ...prev, is_public: !prev.is_public }))}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-colors
                    ${form.is_public
                      ? 'border-green-200 bg-green-50 text-green-700'
                      : 'border-yellow-200 bg-yellow-50 text-yellow-700'}`}
                >
                  <span className="flex items-center gap-2">
                    {form.is_public ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    {form.is_public ? '公开' : '仅内部'}
                  </span>
                  <div className={`w-9 h-5 rounded-full transition-colors ${form.is_public ? 'bg-green-500' : 'bg-gray-300'}`}>
                    <div className={`w-4 h-4 rounded-full bg-white shadow transform transition-transform mt-0.5
                      ${form.is_public ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </div>
                </button>
              </div>

              {/* 状态选择 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">文章状态</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setForm((prev) => ({ ...prev, status: 'draft' }))}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-colors
                      ${form.status === 'draft'
                        ? 'border-yellow-300 bg-yellow-50 text-yellow-700'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                  >
                    草稿
                  </button>
                  <button
                    onClick={() => setForm((prev) => ({ ...prev, status: 'published' }))}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-colors
                      ${form.status === 'published'
                        ? 'border-green-300 bg-green-50 text-green-700'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                  >
                    发布
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="card space-y-3">
            <button
              onClick={() => handleSubmit('published')}
              disabled={saving}
              className="btn-primary w-full"
            >
              <Save className="w-4 h-4 mr-2" />
              {saving ? '保存中...' : '发布文章'}
            </button>
            <button
              onClick={() => handleSubmit('draft')}
              disabled={saving}
              className="btn-secondary w-full text-sm"
            >
              <FileText className="w-4 h-4 mr-2" />
              保存为草稿
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
