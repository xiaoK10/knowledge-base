import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import { ProtectedRoute, EmployeeRoute, AdminRoute } from './components/common/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import ArticleListPage from './pages/ArticleListPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import ArticleEditPage from './pages/ArticleEditPage';
import CategoryManagePage from './pages/CategoryManagePage';
import UserManagePage from './pages/UserManagePage';
import SearchResultPage from './pages/SearchResultPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<HomePage />} />
        <Route path="/articles" element={<ArticleListPage />} />
        <Route path="/articles/:slug" element={<ArticleDetailPage />} />
        <Route
          path="/articles/new"
          element={
            <EmployeeRoute>
              <ArticleEditPage />
            </EmployeeRoute>
          }
        />
        <Route
          path="/articles/:slug/edit"
          element={
            <EmployeeRoute>
              <ArticleEditPage />
            </EmployeeRoute>
          }
        />
        <Route
          path="/categories"
          element={
            <EmployeeRoute>
              <CategoryManagePage />
            </EmployeeRoute>
          }
        />
        <Route
          path="/users"
          element={
            <AdminRoute>
              <UserManagePage />
            </AdminRoute>
          }
        />
        <Route path="/search" element={<SearchResultPage />} />
      </Route>
    </Routes>
  );
}
