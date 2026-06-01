import { useState, useEffect } from 'react';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../api/categories';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { Plus, Edit3, Trash2, FolderOpen, X } from 'lucide-react';

export default function CategoryManagePage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [modalForm, setModalForm] = useState({ name: '', slug: '', sort_order: 0 });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getCategories();
      setCategories(res.data?.categories || res.data || []);
    } catch (err) {
      setError(err.response?.data?.detail || '加载分类列表失败');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingCategory(null);
    setModalForm({ name: '', slug: '', sort_order: categories.length });
    setShowModal(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setModalForm({
      name: cat.name || '',
      slug: cat.slug || '',
      sort_order: cat.sort_order || 0,
    });
    setShowModal(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!modalForm.name.trim()) {
      setError('请输入分类名称');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      if (editingCategory) {
        await updateCategory(editingCategory.id, modalForm);
      } else {
        await createCategory(modalForm);
      }
      setShowModal(false);
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.detail || '保存分类失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteCategory(deleteTarget.id);
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.detail || '删除分类失败');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="正在加载分类列表..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-gray-900">分类管理</h1>
          <p className="text-sm text-gray-500 mt-1">管理知识库文章的分类目录</p>
        </div>
        <button onClick={openCreateModal} className="btn-primary text-sm !py-2 !px-4">
          <Plus className="w-4 h-4 mr-1" />
          新建分类
        </button>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {categories.length === 0 ? (
        <div className="card text-center py-12">
          <FolderOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">暂无分类</p>
          <button onClick={openCreateModal} className="mt-3 text-sm text-amber-warm hover:underline">
            创建第一个分类
          </button>
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  名称
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Slug
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  文章数
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  排序
                </th>
                <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-medium text-gray-900">{cat.name}</span>
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600">
                      {cat.slug}
                    </code>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {cat.article_count ?? 0}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {cat.sort_order ?? 0}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEditModal(cat)}
                        className="p-2 text-gray-400 hover:text-amber-warm hover:bg-amber-50 rounded-lg transition-colors"
                        title="编辑"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(cat)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="删除"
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
      )}

      {/* 新建/编辑模态框 */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-serif font-semibold text-gray-900">
                {editingCategory ? '编辑分类' : '新建分类'}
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
                <label className="block text-sm font-medium text-gray-700 mb-1.5">分类名称</label>
                <input
                  type="text"
                  value={modalForm.name}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="输入分类名称"
                  autoFocus
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm
                             focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Slug</label>
                <input
                  type="text"
                  value={modalForm.slug}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, slug: e.target.value }))}
                  placeholder="category-slug"
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-mono
                             focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">排序</label>
                <input
                  type="number"
                  value={modalForm.sort_order}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm
                             focus:outline-none focus:ring-2 focus:ring-amber-warm/30 focus:border-amber-warm"
                />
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
                  {submitting ? '保存中...' : editingCategory ? '更新' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 删除确认 */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="删除分类"
        message={`确定要删除分类「${deleteTarget?.name}」吗？删除后该分类下的文章将失去分类归属。`}
        confirmText="删除"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
