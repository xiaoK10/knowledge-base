from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base, SessionLocal, create_fts_tables
from app.models import User, Category, Article
from app.services.auth_service import get_password_hash
from app.routers import auth, users, categories, articles, search


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期：启动时创建数据库表和初始数据。"""
    # Create all tables
    Base.metadata.create_all(bind=engine)
    # Create FTS5 virtual tables
    create_fts_tables()

    # Seed default data
    db = SessionLocal()
    try:
        _seed_initial_data(db)
    finally:
        db.close()

    yield


def _seed_initial_data(db):
    """初始化默认管理员账户和示例分类数据。"""
    # Create default admin user if not exists
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        admin = User(
            username="admin",
            password_hash=get_password_hash("admin123"),
            display_name="系统管理员",
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)

    # Create default employee user if not exists
    employee = db.query(User).filter(User.username == "employee").first()
    if not employee:
        employee = User(
            username="employee",
            password_hash=get_password_hash("employee123"),
            display_name="知识管理员",
            role="employee",
            is_active=True,
        )
        db.add(employee)
        db.commit()
        db.refresh(employee)

    # Create sample categories if no categories exist
    existing_categories = db.query(Category).count()
    if existing_categories == 0:
        sample_categories = [
            Category(name="产品文档", slug="product-docs", description="产品相关文档", sort_order=1),
            Category(name="技术文档", slug="tech-docs", description="技术开发文档", sort_order=2),
            Category(name="运维指南", slug="ops-guide", description="运维操作指南", sort_order=3),
            Category(name="规章制度", slug="policies", description="公司规章制度", sort_order=4),
            Category(name="培训资料", slug="training", description="员工培训相关资料", sort_order=5),
        ]
        for cat in sample_categories:
            db.add(cat)
        db.commit()


# Create FastAPI app
app = FastAPI(
    title="企业知识库 API",
    description="企业知识库后端服务，提供文章管理、全文搜索、用户权限管理等功能。",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS 配置 — 内网环境允许所有来源
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 挂载路由
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(categories.router)
app.include_router(articles.router)
app.include_router(search.router)


@app.get("/", summary="服务状态")
def root():
    """返回服务状态信息。"""
    return {
        "service": "企业知识库 API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
        "redoc": "/redoc",
    }
