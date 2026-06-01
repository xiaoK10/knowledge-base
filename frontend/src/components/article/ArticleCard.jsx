import { Link } from 'react-router-dom';
import { Eye, Clock, User, Tag } from 'lucide-react';

export default function ArticleCard({ article }) {
  const summary = article.content
    ? article.content.replace(/[#*`>\[\]()!\-|]/g, '').substring(0, 150)
    : '';

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now - d;
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`;
    return d.toLocaleDateString('zh-CN');
  };

  return (
    <Link
      to={`/articles/${article.slug}`}
      className="card block hover:shadow-lg hover:border-amber-warm/20 transition-all duration-300 group"
    >
      <div className="flex flex-col h-full">
        {/* 状态标签和分类 */}
        <div className="flex items-center gap-2 mb-3">
          {article.status === 'draft' && (
            <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">
              草稿
            </span>
          )}
          {article.is_public === false && (
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
              仅内部
            </span>
          )}
          {article.category && (
            <span className="text-xs bg-navy/5 text-navy px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
              <Tag className="w-3 h-3" />
              {article.category.name || article.category}
            </span>
          )}
        </div>

        {/* 标题 */}
        <h3 className="text-lg font-serif font-bold text-gray-900 mb-2 group-hover:text-amber-warm transition-colors line-clamp-2">
          {article.title}
        </h3>

        {/* 摘要 */}
        <p className="text-sm text-gray-600 flex-1 mb-4 line-clamp-3">
          {summary || '暂无摘要'}
        </p>

        {/* 元信息 */}
        <div className="flex items-center gap-4 text-xs text-gray-500 border-t border-gray-100 pt-3">
          <span className="flex items-center gap-1">
            <User className="w-3.5 h-3.5" />
            {article.author?.display_name || article.author?.username || '未知'}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {formatDate(article.created_at)}
          </span>
          <span className="flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            {article.view_count || 0}
          </span>
        </div>
      </div>
    </Link>
  );
}
