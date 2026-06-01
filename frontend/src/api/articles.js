import client from './client';

export function getArticles(params) {
  return client.get('/articles', { params });
}

export function getArticle(slug) {
  return client.get(`/articles/${slug}`);
}

export function createArticle(data) {
  return client.post('/articles', data);
}

export function updateArticle(slug, data) {
  return client.put(`/articles/${slug}`, data);
}

export function deleteArticle(slug) {
  return client.delete(`/articles/${slug}`);
}
