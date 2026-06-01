const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { initDatabase, queryAll, queryOne, run, saveDatabase } = require('./db');

const SECRET_KEY = 'knowledge-base-secret-key-change-in-production-64chars!!';
const PORT = 8000;

const app = express();
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));

// ============ JWT Middleware ============

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ detail: '未提供认证令牌' });
  }
  try {
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, SECRET_KEY);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ detail: '认证令牌无效或已过期' });
  }
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }
  try {
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, SECRET_KEY);
    req.user = payload;
  } catch (err) {
    req.user = null;
  }
  next();
}

function requireEmployee(req, res, next) {
  if (!req.user || (req.user.role !== 'employee' && req.user.role !== 'admin')) {
    return res.status(403).json({ detail: '需要员工及以上权限' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ detail: '需要管理员权限' });
  }
  next();
}

function getUserRole(req) {
  if (!req.user) return 'customer';
  return req.user.role;
}

// ============ Slug Generator ============

function generateSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim('-')
    .substring(0, 200);
}

// ============ Auth Routes ============

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ detail: '用户名和密码不能为空' });
  }

  const user = queryOne("SELECT * FROM users WHERE username = ? AND is_active = 1", [username]);
  if (!user) {
    return res.status(401).json({ detail: '用户名或密码错误' });
  }

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ detail: '用户名或密码错误' });
  }

  const payload = { sub: String(user.id), username: user.username, role: user.role };
  const token = jwt.sign(payload, SECRET_KEY, { expiresIn: '24h' });

  const expiresIn = 24 * 60 * 60;

  res.json({
    access_token: token,
    token_type: 'bearer',
    expires_in: expiresIn,
    user: {
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      role: user.role,
    },
  });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  const user = queryOne("SELECT id, username, display_name, role, is_active, created_at, updated_at FROM users WHERE id = ?", [req.user.sub]);
  if (!user) {
    return res.status(404).json({ detail: '用户不存在' });
  }
  res.json(user);
});

app.post('/api/auth/change-password', authenticate, (req, res) => {
  const { old_password, new_password } = req.body;
  if (!old_password || !new_password) {
    return res.status(400).json({ detail: '旧密码和新密码不能为空' });
  }
  if (new_password.length < 6) {
    return res.status(400).json({ detail: '新密码长度不能少于6位' });
  }
  if (old_password === new_password) {
    return res.status(400).json({ detail: '新密码不能与旧密码相同' });
  }

  const user = queryOne("SELECT * FROM users WHERE id = ?", [req.user.sub]);
  if (!bcrypt.compareSync(old_password, user.password_hash)) {
    return res.status(400).json({ detail: '旧密码不正确' });
  }

  const hash = bcrypt.hashSync(new_password, 10);
  run("UPDATE users SET password_hash = ?, updated_at = datetime('now','localtime') WHERE id = ?", [hash, req.user.sub]);
  res.json({ message: '密码修改成功' });
});

// ============ User Routes ============

app.get('/api/users', authenticate, requireAdmin, (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const pageSize = Math.min(parseInt(req.query.page_size) || 20, 100);
  const { role, is_active, search } = req.query;

  let where = 'WHERE 1=1';
  const params = [];

  if (role) { where += ' AND role = ?'; params.push(role); }
  if (is_active !== undefined) { where += ' AND is_active = ?'; params.push(is_active === 'true' || is_active === '1' ? 1 : 0); }
  if (search) { where += ' AND (username LIKE ? OR display_name LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

  const countRow = queryOne(`SELECT COUNT(*) as cnt FROM users ${where}`, params);
  const total = countRow ? countRow.cnt : 0;

  const offset = (page - 1) * pageSize;
  const items = queryAll(
    `SELECT id, username, display_name, role, is_active, created_at, updated_at FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  res.json({ total, page, page_size: pageSize, items });
});

app.post('/api/users', authenticate, requireAdmin, (req, res) => {
  const { username, password, display_name, role } = req.body;
  if (!username || !password || !display_name) {
    return res.status(400).json({ detail: '用户名、密码和显示名不能为空' });
  }
  if (password.length < 6) {
    return res.status(400).json({ detail: '密码长度不能少于6位' });
  }

  const existing = queryOne("SELECT id FROM users WHERE username = ?", [username]);
  if (existing) {
    return res.status(409).json({ detail: '用户名已存在' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const userRole = role || 'customer';
  run(
    "INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)",
    [username, hash, display_name, userRole]
  );

  const user = queryOne("SELECT id, username, display_name, role, is_active, created_at, updated_at FROM users WHERE username = ?", [username]);
  res.status(201).json(user);
});

app.put('/api/users/:id', authenticate, requireAdmin, (req, res) => {
  const userId = parseInt(req.params.id);
  const user = queryOne("SELECT * FROM users WHERE id = ?", [userId]);
  if (!user) {
    return res.status(404).json({ detail: '用户不存在' });
  }

  const updates = [];
  const params = [];

  if (req.body.display_name !== undefined) { updates.push('display_name = ?'); params.push(req.body.display_name); }
  if (req.body.role !== undefined) { updates.push('role = ?'); params.push(req.body.role); }
  if (req.body.is_active !== undefined) { updates.push('is_active = ?'); params.push(req.body.is_active ? 1 : 0); }
  if (req.body.password) {
    if (req.body.password.length < 6) {
      return res.status(400).json({ detail: '密码长度不能少于6位' });
    }
    updates.push('password_hash = ?');
    params.push(bcrypt.hashSync(req.body.password, 10));
  }

  if (updates.length === 0) {
    return res.status(400).json({ detail: '没有提供要更新的字段' });
  }

  updates.push("updated_at = datetime('now','localtime')");
  params.push(userId);

  run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

  const updated = queryOne("SELECT id, username, display_name, role, is_active, created_at, updated_at FROM users WHERE id = ?", [userId]);
  res.json(updated);
});

app.delete('/api/users/:id', authenticate, requireAdmin, (req, res) => {
  const userId = parseInt(req.params.id);
  if (userId === parseInt(req.user.sub)) {
    return res.status(400).json({ detail: '不能删除自己' });
  }

  const user = queryOne("SELECT id FROM users WHERE id = ?", [userId]);
  if (!user) {
    return res.status(404).json({ detail: '用户不存在' });
  }

  run("DELETE FROM users WHERE id = ?", [userId]);
  res.json({ detail: '用户已删除' });
});

// ============ Category Routes ============

app.get('/api/categories', optionalAuth, (req, res) => {
  const categories = queryAll("SELECT c.*, (SELECT COUNT(*) FROM articles WHERE category_id = c.id) as article_count FROM categories c ORDER BY c.sort_order, c.id");

  // Build tree structure
  const map = {};
  const roots = [];
  for (const cat of categories) {
    cat.children = [];
    map[cat.id] = cat;
  }
  for (const cat of categories) {
    if (cat.parent_id && map[cat.parent_id]) {
      map[cat.parent_id].children.push(cat);
    } else {
      roots.push(cat);
    }
  }
  // Clean up parent_id from display
  for (const cat of categories) {
    delete cat.children;
  }
  // Rebuild with children
  function buildTree(list) {
    const map2 = {};
    const roots2 = [];
    for (const cat of list) {
      map2[cat.id] = { ...cat, children: [] };
    }
    for (const cat of list) {
      const node = map2[cat.id];
      if (cat.parent_id && map2[cat.parent_id]) {
        map2[cat.parent_id].children.push(node);
      } else {
        roots2.push(node);
      }
    }
    return roots2;
  }

  res.json({ categories: buildTree(categories) });
});

app.post('/api/categories', authenticate, requireEmployee, (req, res) => {
  const { name, slug, description, parent_id, sort_order } = req.body;
  if (!name) {
    return res.status(400).json({ detail: '分类名称不能为空' });
  }

  const catSlug = slug || generateSlug(name);
  const existing = queryOne("SELECT id FROM categories WHERE slug = ?", [catSlug]);
  if (existing) {
    return res.status(409).json({ detail: '分类标识已存在' });
  }

  run(
    "INSERT INTO categories (name, slug, description, parent_id, sort_order) VALUES (?, ?, ?, ?, ?)",
    [name, catSlug, description || null, parent_id || null, sort_order || 0]
  );

  const cat = queryOne("SELECT * FROM categories WHERE slug = ?", [catSlug]);
  res.status(201).json(cat);
});

app.put('/api/categories/:id', authenticate, requireEmployee, (req, res) => {
  const catId = parseInt(req.params.id);
  const cat = queryOne("SELECT * FROM categories WHERE id = ?", [catId]);
  if (!cat) {
    return res.status(404).json({ detail: '分类不存在' });
  }

  const updates = [];
  const params = [];

  if (req.body.name !== undefined) { updates.push('name = ?'); params.push(req.body.name); }
  if (req.body.slug !== undefined) { updates.push('slug = ?'); params.push(req.body.slug); }
  if (req.body.description !== undefined) { updates.push('description = ?'); params.push(req.body.description); }
  if (req.body.parent_id !== undefined) { updates.push('parent_id = ?'); params.push(req.body.parent_id); }
  if (req.body.sort_order !== undefined) { updates.push('sort_order = ?'); params.push(req.body.sort_order); }

  if (updates.length === 0) {
    return res.status(400).json({ detail: '没有提供要更新的字段' });
  }

  params.push(catId);
  run(`UPDATE categories SET ${updates.join(', ')} WHERE id = ?`, params);

  const updated = queryOne("SELECT * FROM categories WHERE id = ?", [catId]);
  res.json(updated);
});

app.delete('/api/categories/:id', authenticate, requireAdmin, (req, res) => {
  const catId = parseInt(req.params.id);
  const cat = queryOne("SELECT id FROM categories WHERE id = ?", [catId]);
  if (!cat) {
    return res.status(404).json({ detail: '分类不存在' });
  }

  // Move articles to no category or check
  const articleCount = queryOne("SELECT COUNT(*) as cnt FROM articles WHERE category_id = ?", [catId]);
  if (articleCount && articleCount.cnt > 0) {
    return res.status(400).json({ detail: '该分类下还有文章，请先删除或移动文章' });
  }

  run("DELETE FROM categories WHERE id = ?", [catId]);
  res.json({ detail: '分类已删除' });
});

// ============ Article Routes ============

function articleToList(article) {
  const excerpt = (article.content || '').substring(0, 200);
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt,
    category: article.category_id ? queryOne("SELECT id, name, slug FROM categories WHERE id = ?", [article.category_id]) : null,
    author: article.author_id ? queryOne("SELECT id, display_name FROM users WHERE id = ?", [article.author_id]) : null,
    is_public: !!article.is_public,
    status: article.status,
    view_count: article.view_count || 0,
    created_at: article.created_at,
    updated_at: article.updated_at,
  };
}

function articleToDetail(article) {
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    content: article.content,
    category: article.category_id ? queryOne("SELECT id, name, slug FROM categories WHERE id = ?", [article.category_id]) : null,
    author: article.author_id ? queryOne("SELECT id, display_name FROM users WHERE id = ?", [article.author_id]) : null,
    is_public: !!article.is_public,
    status: article.status,
    view_count: article.view_count || 0,
    created_at: article.created_at,
    updated_at: article.updated_at,
  };
}

app.get('/api/articles', optionalAuth, (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const pageSize = Math.min(parseInt(req.query.page_size) || 20, 100);
  const categoryId = req.query.category_id ? parseInt(req.query.category_id) : null;
  const status = req.query.status || null;
  const sortBy = req.query.sort_by || 'updated_at';
  const sortOrder = req.query.sort_order || 'desc';
  const userRole = getUserRole(req);

  const allowedSorts = ['updated_at', 'created_at', 'view_count'];
  const sortField = allowedSorts.includes(sortBy) ? sortBy : 'updated_at';
  const order = sortOrder === 'asc' ? 'ASC' : 'DESC';

  let where = 'WHERE 1=1';
  const params = [];

  if (userRole === 'customer') {
    where += ' AND is_public = 1 AND status = ?';
    params.push('published');
  } else if (status) {
    where += ' AND status = ?';
    params.push(status);
  }

  if (categoryId) {
    where += ' AND category_id = ?';
    params.push(categoryId);
  }

  const countRow = queryOne(`SELECT COUNT(*) as cnt FROM articles ${where}`, params);
  const total = countRow ? countRow.cnt : 0;

  const offset = (page - 1) * pageSize;
  const articles = queryAll(
    `SELECT * FROM articles ${where} ORDER BY ${sortField} ${order} LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  res.json({
    total,
    page,
    page_size: pageSize,
    items: articles.map(articleToList),
  });
});

app.get('/api/articles/:slug', optionalAuth, (req, res) => {
  const article = queryOne("SELECT * FROM articles WHERE slug = ?", [req.params.slug]);
  if (!article) {
    return res.status(404).json({ detail: '文章不存在' });
  }

  const userRole = getUserRole(req);
  if (userRole === 'customer') {
    if (!article.is_public || article.status !== 'published') {
      return res.status(404).json({ detail: '文章不存在' });
    }
  }

  // Increment view count
  run("UPDATE articles SET view_count = view_count + 1 WHERE id = ?", [article.id]);
  article.view_count += 1;

  res.json(articleToDetail(article));
});

app.post('/api/articles', authenticate, requireEmployee, (req, res) => {
  const { title, slug, content, category_id, is_public, status } = req.body;
  if (!title || !content || !category_id) {
    return res.status(400).json({ detail: '标题、内容和分类不能为空' });
  }

  // Validate category
  const cat = queryOne("SELECT id FROM categories WHERE id = ?", [category_id]);
  if (!cat) {
    return res.status(400).json({ detail: '分类不存在' });
  }

  const articleSlug = slug || generateSlug(title);
  const existing = queryOne("SELECT id FROM articles WHERE slug = ?", [articleSlug]);
  if (existing) {
    return res.status(409).json({ detail: '文章标识已存在' });
  }

  run(
    "INSERT INTO articles (title, slug, content, category_id, author_id, is_public, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [title, articleSlug, content, category_id, req.user.sub, is_public !== false ? 1 : 0, status || 'published']
  );

  const article = queryOne("SELECT * FROM articles WHERE slug = ?", [articleSlug]);
  res.status(201).json(articleToDetail(article));
});

app.put('/api/articles/:slug', authenticate, requireEmployee, (req, res) => {
  const article = queryOne("SELECT * FROM articles WHERE slug = ?", [req.params.slug]);
  if (!article) {
    return res.status(404).json({ detail: '文章不存在' });
  }

  const updates = [];
  const params = [];

  if (req.body.title !== undefined) { updates.push('title = ?'); params.push(req.body.title); }
  if (req.body.content !== undefined) { updates.push('content = ?'); params.push(req.body.content); }
  if (req.body.category_id !== undefined) {
    const cat = queryOne("SELECT id FROM categories WHERE id = ?", [req.body.category_id]);
    if (!cat) return res.status(400).json({ detail: '分类不存在' });
    updates.push('category_id = ?'); params.push(req.body.category_id);
  }
  if (req.body.is_public !== undefined) { updates.push('is_public = ?'); params.push(req.body.is_public ? 1 : 0); }
  if (req.body.status !== undefined) { updates.push('status = ?'); params.push(req.body.status); }

  if (req.body.slug !== undefined && req.body.slug !== req.params.slug) {
    const existing = queryOne("SELECT id FROM articles WHERE slug = ? AND id != ?", [req.body.slug, article.id]);
    if (existing) return res.status(409).json({ detail: '文章标识已存在' });
    updates.push('slug = ?'); params.push(req.body.slug);
  }

  if (updates.length === 0) {
    return res.status(400).json({ detail: '没有提供要更新的字段' });
  }

  updates.push("updated_at = datetime('now','localtime')");
  params.push(article.id);

  run(`UPDATE articles SET ${updates.join(', ')} WHERE id = ?`, params);

  const updated = queryOne("SELECT * FROM articles WHERE id = ?", [article.id]);

  res.json(articleToDetail(updated));
});

app.delete('/api/articles/:slug', authenticate, requireEmployee, (req, res) => {
  const article = queryOne("SELECT * FROM articles WHERE slug = ?", [req.params.slug]);
  if (!article) {
    return res.status(404).json({ detail: '文章不存在' });
  }

  run("DELETE FROM articles WHERE id = ?", [article.id]);

  res.json({ detail: '文章已删除' });
});

// ============ Search Routes ============

app.get('/api/search', optionalAuth, (req, res) => {
  const { q, page: p, page_size: ps, category_id } = req.query;
  if (!q || !q.trim()) {
    return res.status(400).json({ detail: '搜索关键词不能为空' });
  }

  const page = parseInt(p) || 1;
  const pageSize = Math.min(parseInt(ps) || 20, 100);
  const userRole = getUserRole(req);

  const safeKeyword = q.replace(/"/g, '').replace(/'/g, '');
  if (!safeKeyword.trim()) {
    return res.json({ query: q, total: 0, page: 1, page_size: pageSize, items: [] });
  }

  try {
    // Use LIKE-based search
    const likePattern = `%${safeKeyword}%`;
    let where = 'WHERE (title LIKE ? OR content LIKE ?)';
    let params = [likePattern, likePattern];

    if (userRole === 'customer') {
      where += " AND is_public = 1 AND status = 'published'";
    }

    if (category_id) {
      where += ' AND category_id = ?';
      params.push(parseInt(category_id));
    }

    // Get total count
    const countRow = queryOne(`SELECT COUNT(*) as cnt FROM articles ${where}`, params);
    const total = countRow ? countRow.cnt : 0;

    // Get paginated results
    const offset = (page - 1) * pageSize;
    const articles = queryAll(
      `SELECT * FROM articles ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    res.json({
      query: q,
      total,
      page,
      page_size: pageSize,
      items: articles.map(articleToList),
    });
  } catch (err) {
    console.error('Search error:', err);
    res.json({ query: q, total: 0, page: 1, page_size: pageSize, items: [] });
  }
});

// ============ Health Check ============

app.get('/', (req, res) => {
  res.json({
    service: '企业知识库 API',
    version: '1.0.0',
    status: 'running',
    docs: '/docs',
  });
});

// ============ Start Server ============

async function start() {
  await initDatabase();
  console.log('✅ 数据库初始化完成');

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ 企业知识库后端已启动: http://localhost:${PORT}`);
    console.log(`📖 默认管理员: admin / admin123`);
    console.log(`📖 默认员工账户: employee / employee123`);
    console.log(`📖 默认客户账户: customer / customer123`);
    console.log('');
  });
}

start().catch(err => {
  console.error('启动失败:', err);
  process.exit(1);
});
