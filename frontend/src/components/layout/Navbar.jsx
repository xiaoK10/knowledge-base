import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ChangePasswordModal from '../common/ChangePasswordModal';
import {
  Search,
  User,
  LogOut,
  Key,
  PlusCircle,
  ChevronDown,
  BookOpen,
} from 'lucide-react';

const ROLE_LABELS = {
  admin: '管理员',
  employee: '员工',
  viewer: '访客',
};

export default function Navbar() {
  const { user, logout, isEmployee } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <nav className="bg-navy text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-full mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* 左侧：Logo + 首页 */}
            <div className="flex items-center space-x-6">
              <Link to="/" className="flex items-center space-x-2 group">
                <BookOpen className="w-6 h-6 text-amber-warm" />
                <span className="text-xl font-serif font-bold text-white group-hover:text-amber-warm transition-colors">
                  企业知识库
                </span>
              </Link>
              <Link
                to="/"
                className="hidden sm:inline-flex text-sm text-gray-300 hover:text-white transition-colors"
              >
                首页
              </Link>
              <Link
                to="/articles"
                className="hidden sm:inline-flex text-sm text-gray-300 hover:text-white transition-colors"
              >
                浏览文章
              </Link>
            </div>

            {/* 中间：搜索框 */}
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-8">
              <div className="relative w-full">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索文章..."
                  className="w-full bg-navy-light text-white placeholder-gray-400 rounded-lg pl-10 pr-4 py-2
                             text-sm border border-navy-lighter focus:outline-none focus:border-amber-warm
                             transition-colors"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>
            </form>

            {/* 右侧：用户操作 */}
            <div className="flex items-center space-x-3">
              {isEmployee && (
                <Link
                  to="/articles/new"
                  className="btn-primary text-sm !py-2 !px-4"
                >
                  <PlusCircle className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">新建文章</span>
                </Link>
              )}

              {/* 用户下拉菜单 */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center space-x-2 bg-navy-light hover:bg-navy-lighter rounded-lg
                             px-3 py-2 transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-amber-warm text-navy flex items-center justify-center
                                  text-xs font-bold">
                    {user?.display_name ? user.display_name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-sm font-medium leading-tight">
                      {user?.display_name || user?.username || '用户'}
                    </div>
                    <div className="text-xs text-gray-400 leading-tight">
                      {ROLE_LABELS[user?.role] || user?.role}
                    </div>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
                </button>

                {showDropdown && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200
                                  py-1 z-50 animate-fadeIn">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <div className="text-sm font-medium text-gray-900">
                        {user?.display_name || user?.username}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {ROLE_LABELS[user?.role] || user?.role}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        setShowChangePwd(true);
                      }}
                      className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700
                                 hover:bg-gray-50 transition-colors"
                    >
                      <Key className="w-4 h-4 mr-2 text-gray-400" />
                      修改密码
                    </button>
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2.5 text-sm text-red-600
                                 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      退出登录
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* 修改密码弹窗 - 使用 Portal 渲染到 body，避免被 nav 的 sticky/z-index 遮挡 */}
      {showChangePwd && createPortal(
        <ChangePasswordModal
          isOpen={true}
          onClose={() => setShowChangePwd(false)}
        />,
        document.body
      )}
    </>
  );
}
