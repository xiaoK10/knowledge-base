import { useState } from 'react';
import { changePassword } from '../../api/auth';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle, X, Shield } from 'lucide-react';

export default function ChangePasswordModal({ isOpen, onClose }) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPwd, setShowOldPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  if (!isOpen) return null;

  const resetForm = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowOldPwd(false);
    setShowNewPwd(false);
    setShowConfirmPwd(false);
    setError('');
    setSuccess(false);
    setFieldErrors({});
  };

  const validate = () => {
    const errors = {};

    if (!oldPassword.trim()) {
      errors.oldPassword = '请输入当前密码';
    }

    if (!newPassword) {
      errors.newPassword = '请输入新密码';
    } else if (newPassword.length < 6) {
      errors.newPassword = '新密码长度不能少于6位';
    } else if (newPassword === oldPassword) {
      errors.newPassword = '新密码不能与当前密码相同';
    } else if (/[\u4e00-\u9fa5]/.test(newPassword)) {
      errors.newPassword = '密码不能包含中文字符';
    }

    if (!confirmPassword) {
      errors.confirmPassword = '请再次输入新密码';
    } else if (confirmPassword !== newPassword) {
      errors.confirmPassword = '两次输入的新密码不一致';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validate()) return;

    try {
      setLoading(true);
      await changePassword({
        old_password: oldPassword,
        new_password: newPassword,
      });
      setSuccess(true);
      setTimeout(() => {
        resetForm();
        onClose();
      }, 1500);
    } catch (err) {
      const msg = err.response?.data?.detail || '密码修改失败，请稍后重试';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  // 密码强度评估
  const getPasswordStrength = (pwd) => {
    if (!pwd || pwd.length < 6) return { level: 0, label: '', color: '' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^a-zA-Z\d]/.test(pwd)) score++;
    const levels = [
      { level: 1, label: '弱', color: 'bg-red-500' },
      { level: 2, label: '一般', color: 'bg-orange-500' },
      { level: 3, label: '较强', color: 'bg-yellow-500' },
      { level: 4, label: '强', color: 'bg-green-500' },
    ];
    return levels[Math.min(score, levels.length - 1)];
  };

  const strength = getPasswordStrength(newPassword);

  if (success) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center">
        {/* 遮罩 */}
        <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
        {/* 成功提示 */}
        <div className="relative bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4 text-center animate-fadeIn">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-xl font-serif font-bold text-gray-900 mb-2">密码修改成功</h3>
          <p className="text-gray-500 text-sm mb-6">
            你的密码已成功更新，请使用新密码登录。
          </p>
          <button
            onClick={handleClose}
            className="btn-primary w-full"
          >
            关闭
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* 遮罩 */}
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />

      {/* 弹窗 */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full animate-fadeIn" onClick={(e) => e.stopPropagation()}>
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-warm/10">
              <Shield className="w-5 h-5 text-amber-warm" />
            </div>
            <div>
              <h2 className="text-lg font-serif font-bold text-gray-900">修改密码</h2>
              <p className="text-xs text-gray-500">更新你的登录密码</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* 表单 */}
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {/* 当前密码 */}
          <div>
            <label htmlFor="oldPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
              当前密码
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="w-4 h-4 text-gray-400" />
              </div>
              <input
                id="oldPassword"
                type={showOldPwd ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => { setOldPassword(e.target.value); setFieldErrors(prev => ({ ...prev, oldPassword: '' })); }}
                placeholder="请输入当前密码"
                autoComplete="current-password"
                autoFocus
                className={`w-full pl-10 pr-10 py-2.5 rounded-lg border text-sm transition-colors
                  focus:outline-none focus:ring-2 focus:ring-amber-warm/30
                  ${fieldErrors.oldPassword
                    ? 'border-red-300 focus:border-red-500 bg-red-50'
                    : 'border-gray-300 focus:border-amber-warm'}`}
              />
              <button
                type="button"
                onClick={() => setShowOldPwd(!showOldPwd)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showOldPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.oldPassword && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.oldPassword}</p>
            )}
          </div>

          {/* 新密码 */}
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
              新密码
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="w-4 h-4 text-gray-400" />
              </div>
              <input
                id="newPassword"
                type={showNewPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => { setNewPassword(e.target.value); setFieldErrors(prev => ({ ...prev, newPassword: '' })); }}
                placeholder="请输入新密码（至少6位）"
                autoComplete="new-password"
                className={`w-full pl-10 pr-10 py-2.5 rounded-lg border text-sm transition-colors
                  focus:outline-none focus:ring-2 focus:ring-amber-warm/30
                  ${fieldErrors.newPassword
                    ? 'border-red-300 focus:border-red-500 bg-red-50'
                    : 'border-gray-300 focus:border-amber-warm'}`}
              />
              <button
                type="button"
                onClick={() => setShowNewPwd(!showNewPwd)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.newPassword ? (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.newPassword}</p>
            ) : newPassword && (
              <div className="mt-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${strength.color}`}
                      style={{ width: `${(strength.level / 4) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 shrink-0">{strength.label}</span>
                </div>
                <div className="text-xs text-gray-400 mt-1.5">
                  建议包含大写字母、小写字母、数字和特殊字符
                </div>
              </div>
            )}
          </div>

          {/* 确认新密码 */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
              确认新密码
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="w-4 h-4 text-gray-400" />
              </div>
              <input
                id="confirmPassword"
                type={showConfirmPwd ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors(prev => ({ ...prev, confirmPassword: '' })); }}
                placeholder="请再次输入新密码"
                autoComplete="new-password"
                className={`w-full pl-10 pr-10 py-2.5 rounded-lg border text-sm transition-colors
                  focus:outline-none focus:ring-2 focus:ring-amber-warm/30
                  ${fieldErrors.confirmPassword
                    ? 'border-red-300 focus:border-red-500 bg-red-50'
                    : 'border-gray-300 focus:border-amber-warm'}`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.confirmPassword}</p>
            )}
            {confirmPassword && confirmPassword === newPassword && (
              <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                <CheckCircle className="w-3 h-3" /> 密码匹配
              </p>
            )}
          </div>

          {/* 按钮组 */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-700
                         hover:bg-gray-50 transition-colors font-medium"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 btn-primary text-sm"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  修改中...
                </span>
              ) : '确认修改'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
