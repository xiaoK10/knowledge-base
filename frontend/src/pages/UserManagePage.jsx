import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUsers, createUser, updateUser, deleteUser } from '../api/users';
import Pagination from '../components/common/Pagination';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { Plus, Edit3, Trash2, Users, Search, X } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';

const ROLE_LABELS = {
  admin: '管理员',
  employee: '员工',
  viewer: '访客',
};

const ROLE_OPTIONS = [
  { value: 'admin', label: '管理员' },
  { value: 'employee', label: '员工' },
  { value: 'viewer', label: '访客' },
];

export default function UserManagePage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ current: 1, total: 0, pageSize: 10 });

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [modalForm, setModalForm] = useState({
    username: '',
    password: '',
    display_name: '',
    role: 'viewer',
  });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.current,
        limit: pagination.pageSize,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (roleFilter) params.role = roleFilter;

      const res = await getUsers(params);
      const data = res.data;
      if (Array.isArray(data)) {
        setUsers(data);
        setPagination((prev) => ({ ...prev, total: 1 }));
      } else {
        setUsers(data.items || []);
        setPagination((prev) => ({
          ...prev,
          total: data.total_pages || Math.ceil((data.total || 0) / prev.pageSize) || 1,
        }));
      }
    } catch (err) {
      setError(err.response?.data?.detail || '加载用户列表失败');
    } finally {
      setLoading(false);
    }
  }, [pagination.current, pagination.pageSize, debouncedSearch, roleFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setModalForm({ username: '', password: '', display_name: '', role: 'viewer' });
    setShowModal(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setModalForm({
      username: u.username || '',
      password: '',
      display_name: u.display_name || '',
      role: u.role || 'viewer',
    });
    setShowModal(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!modalForm.username.trim()) {
      setError('请输入用户名');
      return;
    }
    if (!editingUser && !modalForm.password) {
      setError('请输入密码');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const data = { ...modalForm };
      if (editingUser && !data.password) {
        delete data.password;
      }

      if (editingUser) {
        await updateUser(editingUser.id, data);
      } else {
        await createUser(data);
      }
      setShowModal(false);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || '保存用户失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteUser(deleteTarget.id);
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || '删除用户失败');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const cannotDelete = (u) => u.id === currentUser?.id;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-gray-900">用户管理</h1>
          <p className="text-sm text-gray-500 mt-1">管理系统用户账号和权限</p>
        </div>
        <button onClick={openCreateModal} className="btn-primary text-sm !py-2 !px-4">
          <Plus className="w-4 h-4 mr-1" />
          新建用户
        </button>
      </div>

      {/* 搜索和筛选 */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPagination((prev) => ({ ...prev, current: 1 }));
              }}
              placeholder="搜索用户名或显示名..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 text-sm
                         focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPagination((prev) => ({ ...prev, current: 1 }));
            }}
            className="px-4 py-2 rounded-lg border border-gray-300 text-sm
                       focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
          >
            <option value="">全部角色</option>
            {ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : users.length === 0 ? (
        <div className="card text-center py-12">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">暂无用户</p>
        </div>
      ) : (
        <>
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      用户名
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      显示名
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      角色
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      状态
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      创建时间
                    </th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-medium text-gray-900">{u.username}</span>
                        {u.id === currentUser?.id && (
                          <span className="ml-2 text-xs bg-amber-warm/10 text-amber-warm px-1.5 py-0.5 rounded">
                            我
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {u.display_name || '-'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                          ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : ''}
                          ${u.role === 'employee' ? 'bg-blue-100 text-blue-700' : ''}
                          ${u.role === 'viewer' ? 'bg-gray-100 text-gray-700' : ''}`}>
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                          ${u.is_active !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {u.is_active !== false ? '正常' : '禁用'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString('zh-CN') : '-'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditModal(u)}
                            className="p-2 text-gray-400 hover:text-amber-warm hover:bg-amber-50 rounded-lg transition-colors"
                            title="编辑"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(u)}
                            disabled={cannotDelete(u)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg
                                       disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            title={cannotDelete(u) ? '不能删除自己' : '删除'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            current={pagination.current}
            total={pagination.total}
            onPageChange={(page) => setPagination((prev) => ({ ...prev, current: page }))}
          />
        </>
      )}

      {/* 新建/编辑模态框 */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-serif font-semibold text-gray-900">
                {editingUser ? '编辑用户' : '新建用户'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">用户名</label>
                <input
                  type="text"
                  value={modalForm.username}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, username: e.target.value }))}
                  placeholder="输入用户名"
                  autoFocus
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm
                             focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  密码{editingUser ? '（留空则不修改）' : ''}
                </label>
                <input
                  type="password"
                  value={modalForm.password}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder={editingUser ? '留空则不修改密码' : '输入密码'}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm
                             focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">显示名</label>
                <input
                  type="text"
                  value={modalForm.display_name}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, display_name: e.target.value }))}
                  placeholder="输入显示名称"
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm
                             focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">角色</label>
                <select
                  value={modalForm.role}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, role: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm
                             focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary text-sm !py-2 !px-4"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary text-sm !py-2 !px-4"
                >
                  {submitting ? '保存中...' : editingUser ? '更新' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 删除确认 */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="删除用户"
        message={`确定要删除用户「${deleteTarget?.username}」吗？此操作不可撤销。`}
        confirmText="删除"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
