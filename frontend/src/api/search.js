import client from './client';

export function search(query, params) {
  return client.get('/search', { params: { q: query, ...params } });
}
