# 📚 企业知识库系统

一个面向公司内部的本地知识库系统，支持员工和客户两种角色访问，提供文章管理、分类组织、全文搜索等功能。

---

## ✨ 功能特性

| 功能 | 说明 |
|------|------|
| 🔐 **三级权限** | 管理员、员工、客户三种角色，精细权限控制 |
| 📝 **文章管理** | Markdown 编辑器，支持分屏实时预览 |
| 🗂️ **分类组织** | 树形分类结构，支持二级分类 |
| 🔍 **全文搜索** | 基于 SQLite FTS5 的全文搜索引擎 |
| 👥 **用户管理** | 管理员可创建/编辑/删除用户账号 |
| 📊 **浏览统计** | 文章浏览计数，热度排行 |
| 🎨 **专业设计** | Refined Editorial 风格，深蓝+琥珀配色 |

---

## 🏗️ 技术架构

```
knowledge-base/
├── backend/          # 后端服务 (Python FastAPI)
│   ├── app/
│   │   ├── models/       # 数据模型 (SQLAlchemy ORM)
│   │   ├── schemas/      # 请求/响应结构 (Pydantic)
│   │   ├── routers/      # API 路由
│   │   ├── services/     # 业务逻辑层
│   │   └── middleware/   # JWT 认证中间件
│   ├── requirements.txt
│   └── start.bat
├── frontend/         # 前端应用 (React + Vite)
│   ├── src/
│   │   ├── pages/        # 页面组件
│   │   ├── components/   # 通用组件
│   │   ├── context/      # 状态管理 (Auth)
│   │   ├── api/          # API 请求封装
│   │   └── hooks/        # 自定义 Hooks
│   └── package.json
└── README.md
```

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + Vite + Tailwind CSS |
| 后端 | Python FastAPI + SQLAlchemy |
| 数据库 | SQLite (WAL 模式) + FTS5 全文索引 |
| 认证 | JWT (HS256, 24h 过期) + bcrypt 密码哈希 |
| 编辑器 | @uiw/react-md-editor (分屏 Markdown) |
| 渲染 | react-markdown + remark-gfm + rehype-highlight |

---

## 🚀 快速开始

### 环境要求

- **后端**: Python 3.9+ 和 pip
- **前端**: Node.js 18+ 和 npm

### 1. 安装并启动后端

```bash
# 进入后端目录
cd knowledge-base/backend

# 安装 Python 依赖
pip install -r requirements.txt

# 启动后端服务 (默认端口 8000)
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Windows 用户可直接双击 `start.bat`。

启动后访问 http://localhost:8000/docs 查看 API 文档。

### 2. 安装并启动前端

```bash
# 进入前端目录
cd knowledge-base/frontend

# 安装依赖
npm install

# 启动开发服务器 (默认端口 3000)
npm run dev
```

访问 http://localhost:3000 打开知识库。

---

## 🔑 默认账户

系统首次启动时会自动创建以下账户：

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| `admin` | `admin123` | 管理员 | 拥有全部权限 |
| `employee` | `employee123` | 员工 | 可管理文章和分类 |

> ⚠️ 首次登录后请立即修改默认密码！

客户账户需由管理员在用户管理页面创建。

---

## 📖 使用指南

### 角色权限矩阵

| 功能 | 管理员 | 员工 | 客户 |
|------|:---:|:---:|:---:|
| 浏览公开文章 | ✅ | ✅ | ✅ |
| 浏览内部文章 | ✅ | ✅ | ❌ |
| 创建/编辑文章 | ✅ | ✅ | ❌ |
| 删除文章 | ✅ | ✅ | ❌ |
| 管理分类 | ✅ | ✅ | ❌ |
| 删除分类 | ✅ | ❌ | ❌ |
| 用户管理 | ✅ | ❌ | ❌ |
| 全文搜索(全部) | ✅ | ✅ | ❌ |
| 全文搜索(公开) | ✅ | ✅ | ✅ |

### 核心操作流程

#### 员工创建文章
1. 使用员工账户登录 → 点击侧边栏「创建文章」
2. 输入标题 → Markdown 编辑器撰写内容 → 设置分类
3. 选择「发布」→ 勾选「公开」则客户可见
4. 点击「保存文章」

#### 客户浏览知识库
1. 使用客户账户登录
2. 在首页查看最新文章，或通过搜索框查找
3. 点击分类导航按主题浏览
4. 点击文章卡片阅读详细内容

#### 管理员管理用户
1. 管理员登录 → 点击「用户管理」
2. 点击「新建用户」→ 填写用户名/密码/显示名/角色
3. 可编辑、启用/禁用、删除用户

---

## 📡 API 接口概览

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | `/api/auth/login` | 用户登录 | 公开 |
| GET | `/api/auth/me` | 当前用户信息 | 登录 |
| GET | `/api/articles` | 文章列表 | 登录(按角色过滤) |
| GET | `/api/articles/{slug}` | 文章详情 | 登录(按角色过滤) |
| POST | `/api/articles` | 创建文章 | 员工+ |
| PUT | `/api/articles/{slug}` | 更新文章 | 员工+ |
| DELETE | `/api/articles/{slug}` | 删除文章 | 员工+ |
| GET | `/api/categories` | 分类树 | 公开 |
| POST | `/api/categories` | 创建分类 | 员工+ |
| PUT | `/api/categories/{id}` | 更新分类 | 员工+ |
| DELETE | `/api/categories/{id}` | 删除分类 | 管理员 |
| GET | `/api/users` | 用户列表 | 管理员 |
| POST | `/api/users` | 创建用户 | 管理员 |
| PUT | `/api/users/{id}` | 更新用户 | 管理员 |
| DELETE | `/api/users/{id}` | 删除用户 | 管理员 |
| GET | `/api/search?q=xxx` | 全文搜索 | 登录(按角色过滤) |

完整 API 文档：启动后端后访问 http://localhost:8000/docs

---

## 🔧 部署到内网服务器

### 方案一：直接运行（推荐用于小团队）

1. 在服务器上安装 Python 3.9+ 和 Node.js 18+
2. 启动后端：`cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000`
3. 打包前端：`cd frontend && npm run build`
4. 使用 `serve` 或 Nginx 托管前端静态文件
5. 配置 Nginx 将 `/api/*` 反向代理到 `http://localhost:8000`

### 方案二：Nginx 反向代理

```nginx
server {
    listen 80;
    server_name kb.yourcompany.local;

    # 前端静态文件
    location / {
        root /path/to/knowledge-base/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 代理
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 环境变量配置

修改 `backend/.env` 文件：

```env
# 生产环境请务必修改为随机长字符串
SECRET_KEY=your-very-long-random-secret-key-here

# Token 过期时间(小时)
ACCESS_TOKEN_EXPIRE_HOURS=24

# 数据库路径
DATABASE_URL=sqlite:///./knowledge_base.db
```

