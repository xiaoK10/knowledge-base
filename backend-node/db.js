const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'knowledge_base.db');
let db = null;
let SQL = null;

async function initDatabase() {
  SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Enable WAL mode
  db.run('PRAGMA journal_mode=WAL');

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username VARCHAR(50) NOT NULL UNIQUE,
      password_hash VARCHAR(128) NOT NULL,
      display_name VARCHAR(100) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'customer',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)`);

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(100) NOT NULL UNIQUE,
      slug VARCHAR(100) NOT NULL UNIQUE,
      description TEXT,
      parent_id INTEGER REFERENCES categories(id),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title VARCHAR(200) NOT NULL,
      slug VARCHAR(200) NOT NULL UNIQUE,
      content TEXT NOT NULL,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      author_id INTEGER NOT NULL REFERENCES users(id),
      is_public INTEGER NOT NULL DEFAULT 1,
      status VARCHAR(20) NOT NULL DEFAULT 'published',
      view_count INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at DATETIME NOT NULL DEFAULT (datetime('now','localtime'))
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_articles_title ON articles(title)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug)`);

  // No FTS5 - use LIKE search instead (sql.js WASM doesn't include FTS5)

  // Seed data
  seedInitialData();

  // Save DB
  saveDatabase();

  return { db, SQL };
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function seedInitialData() {
  const bcrypt = require('bcryptjs');

  // Admin user
  const adminExists = db.exec("SELECT id FROM users WHERE username = 'admin'");
  if (!adminExists.length || !adminExists[0].values.length) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.run(
      "INSERT INTO users (username, password_hash, display_name, role, is_active) VALUES (?, ?, ?, ?, ?)",
      ['admin', hash, '系统管理员', 'admin', 1]
    );
  }

  // Employee user
  const empExists = db.exec("SELECT id FROM users WHERE username = 'employee'");
  if (!empExists.length || !empExists[0].values.length) {
    const hash = bcrypt.hashSync('employee123', 10);
    db.run(
      "INSERT INTO users (username, password_hash, display_name, role, is_active) VALUES (?, ?, ?, ?, ?)",
      ['employee', hash, '知识管理员', 'employee', 1]
    );
  }

  // Customer demo user
  const custExists = db.exec("SELECT id FROM users WHERE username = 'customer'");
  if (!custExists.length || !custExists[0].values.length) {
    const hash = bcrypt.hashSync('customer123', 10);
    db.run(
      "INSERT INTO users (username, password_hash, display_name, role, is_active) VALUES (?, ?, ?, ?, ?)",
      ['customer', hash, '测试客户', 'customer', 1]
    );
  }

  // Sample categories
  const catExists = db.exec("SELECT COUNT(*) as cnt FROM categories");
  if (!catExists.length || catExists[0].values[0][0] === 0) {
    const categories = [
      ['产品文档', 'product-docs', '产品相关文档', null, 1],
      ['技术文档', 'tech-docs', '技术开发文档', null, 2],
      ['运维指南', 'ops-guide', '运维操作指南', null, 3],
      ['规章制度', 'policies', '公司规章制度', null, 4],
      ['培训资料', 'training', '员工培训相关资料', null, 5],
    ];
    for (const [name, slug, desc, parentId, sort] of categories) {
      db.run(
        "INSERT INTO categories (name, slug, description, parent_id, sort_order) VALUES (?, ?, ?, ?, ?)",
        [name, slug, desc, parentId, sort]
      );
    }
  }
}

// Helper: convert sql.js result to array of objects
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function run(sql, params = []) {
  db.run(sql, params);
  saveDatabase();
}

function exec(sql, params = []) {
  const results = db.exec(sql, params);
  return results;
}

module.exports = { initDatabase, DB_PATH, queryAll, queryOne, run, exec, saveDatabase };
