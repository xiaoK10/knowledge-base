import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export function EmployeeRoute({ children }) {
  const { user, loading, isEmployee } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isEmployee) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <div className="text-center">
          <div className="text-6xl mb-4 font-serif text-gray-300">403</div>
          <h2 className="text-xl font-serif text-gray-700 mb-2">权限不足</h2>
          <p className="text-gray-500 mb-4">您没有访问此页面的权限，需要员工或管理员角色。</p>
          <a href="/" className="text-amber-warm hover:underline">返回首页</a>
        </div>
      </div>
    );
  }

  return children;
}

export function AdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <div className="text-center">
          <div className="text-6xl mb-4 font-serif text-gray-300">403</div>
          <h2 className="text-xl font-serif text-gray-700 mb-2">权限不足</h2>
          <p className="text-gray-500 mb-4">您没有访问此页面的权限，需要管理员角色。</p>
          <a href="/" className="text-amber-warm hover:underline">返回首页</a>
        </div>
      </div>
    );
  }

  return children;
}
