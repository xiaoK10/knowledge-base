import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getCategories } from '../../api/categories';
import {
  FolderOpen,
  FileText,
  Tags,
  Users,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';

export default function Sidebar({ collapsed, onToggle }) {
  const { isEmployee, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const res = await getCategories();
      setCategories(res.data?.categories || res.data || []);
    } catch (err) {
      console.error('加载分类失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <aside
      className={`bg-navy-light text-white flex flex-col transition-all duration-300
        ${collapsed ? 'w-16' : 'w-60'}
        min-h-[calc(100vh-4rem)] shrink-0`}
    >
      {/* 收缩按钮 */}
      <button
        onClick={onToggle}
        className="flex items-center justify-center h-12 text-gray-400 hover:text-white
                   hover:bg-navy-lighter transition-colors"
        title={collapsed ? '展开侧边栏' : '收起侧边栏'}
      >
        {collapsed ? <PanelLeft className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
      </button>

      {/* 分类导航 */}
      <div className="flex-1 overflow-y-auto">
        <div className={`px-4 py-3 ${collapsed ? 'hidden' : 'block'}`}>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
            分类导航
          </h3>
        </div>

        {loading ? (
          <div className={`px-4 py-3 ${collapsed ? 'hidden' : 'block'}`}>
            <div className="animate-pulse space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-8 bg-navy-lighter rounded" />
              ))}
            </div>
          </div>
        ) : categories.length === 0 ? (
          <div className={`px-4 py-3 text-sm text-gray-500 ${collapsed ? 'hidden' : 'block'}`}>
            暂无分类
          </div>
        ) : (
          <div className="space-y-0.5 px-2">
            <Link
              to="/articles"
              className={`flex items-center px-3 py-2 rounded-md text-sm transition-colors
                ${isActive('/articles')
                  ? 'bg-navy-lighter text-amber-warm'
                  : 'text-gray-300 hover:bg-navy-lighter hover:text-white'}`}
              title="全部文章"
            >
              <FileText className="w-4 h-4 mr-2 shrink-0" />
              {!collapsed && <span>全部文章</span>}
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/articles?category=${cat.slug || cat.id}`}
                className={`flex items-center px-3 py-2 rounded-md text-sm transition-colors
                  ${location.search.includes(`category=${cat.slug || cat.id}`)
                    ? 'bg-navy-lighter text-amber-warm'
                    : 'text-gray-300 hover:bg-navy-lighter hover:text-white'}`}
                title={cat.name}
              >
                <FolderOpen className="w-4 h-4 mr-2 shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{cat.name}</span>
                    {cat.article_count > 0 && (
                      <span className="text-xs bg-navy-lighter text-gray-400 rounded-full px-1.5 py-0.5 ml-1">
                        {cat.article_count}
                      </span>
                    )}
                  </>
                )}
              </Link>
            ))}
          </div>
        )}

        {/* 管理入口 */}
        {(isEmployee || isAdmin) && (
          <div className={`mt-6 ${collapsed ? 'px-2' : 'px-4'}`}>
            <div className={`mb-2 ${collapsed ? 'hidden' : 'block'}`}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                管理
              </h3>
            </div>
            <div className="space-y-0.5 px-2">
              {isEmployee && (
                <Link
                  to="/categories"
                  className={`flex items-center px-3 py-2 rounded-md text-sm transition-colors
                    ${isActive('/categories')
                      ? 'bg-navy-lighter text-amber-warm'
                      : 'text-gray-300 hover:bg-navy-lighter hover:text-white'}`}
                  title="分类管理"
                >
                  <Tags className="w-4 h-4 mr-2 shrink-0" />
                  {!collapsed && '分类管理'}
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/users"
                  className={`flex items-center px-3 py-2 rounded-md text-sm transition-colors
                    ${isActive('/users')
                      ? 'bg-navy-lighter text-amber-warm'
                      : 'text-gray-300 hover:bg-navy-lighter hover:text-white'}`}
                  title="用户管理"
                >
                  <Users className="w-4 h-4 mr-2 shrink-0" />
                  {!collapsed && '用户管理'}
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部品牌 */}
      {!collapsed && (
        <div className="px-4 py-3 border-t border-navy-lighter">
          <p className="text-xs text-gray-500 text-center">企业知识库 v1.0</p>
        </div>
      )}
    </aside>
  );
}
