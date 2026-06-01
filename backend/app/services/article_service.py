import re
from typing import Optional, List, Tuple

from sqlalchemy import text
from sqlalchemy.orm import Session, joinedload

from app.models.article import Article
from app.models.user import User
from app.models.category import Category


def _generate_slug(title: str) -> str:
    """从标题生成 slug：转小写、空格替换为-、移除特殊字符。"""
    slug = title.lower().strip()
    slug = re.sub(r'[^\w\s-]', '', slug)
    slug = re.sub(r'[\s_]+', '-', slug)
    slug = re.sub(r'-+', '-', slug)
    return slug.strip('-')


def _sync_fts(db: Session, article: Article, action: str = "upsert"):
    """同步 FTS5 索引。

    Args:
        db: 数据库会话
        article: 文章对象
        action: 'upsert'、'delete' 之一
    """
    raw_conn = db.connection().connection.connection  # get raw sqlite3 connection
    try:
        if action == "delete":
            raw_conn.execute(
                "DELETE FROM articles_fts WHERE rowid = ?",
                (article.id,)
            )
        else:
            # Use INSERT OR REPLACE to upsert
            raw_conn.execute(
                "INSERT OR REPLACE INTO articles_fts(rowid, title, content) VALUES (?, ?, ?)",
                (article.id, article.title, article.content)
            )
        raw_conn.commit()
    except Exception:
        # FTS sync failure should not break the main operation
        pass


def create_article(db: Session, data, author_id: int) -> Article:
    """创建文章并同步 FTS 索引。"""
    article = Article(
        title=data.title,
        slug=data.slug or _generate_slug(data.title),
        content=data.content,
        category_id=data.category_id,
        author_id=author_id,
        is_public=data.is_public,
        status=data.status,
    )
    db.add(article)
    db.commit()
    db.refresh(article)
    _sync_fts(db, article, "upsert")
    return article


def update_article(db: Session, article: Article, data) -> Article:
    """更新文章并同步 FTS 索引。"""
    update_data = data.model_dump(exclude_unset=True)

    # If title changed and slug not explicitly provided, regenerate slug
    if "title" in update_data and "slug" not in update_data:
        update_data["slug"] = _generate_slug(update_data["title"])
    elif "slug" in update_data and update_data["slug"] is not None:
        pass  # use the provided slug
    elif "title" in update_data:
        update_data["slug"] = _generate_slug(update_data["title"])

    for key, value in update_data.items():
        setattr(article, key, value)

    db.commit()
    db.refresh(article)
    _sync_fts(db, article, "upsert")
    return article


def delete_article(db: Session, article: Article) -> None:
    """删除文章并同步 FTS 索引。"""
    article_id = article.id
    db.delete(article)
    db.commit()
    # Sync FTS — delete the row
    try:
        raw_conn = db.connection().connection.connection
        raw_conn.execute("DELETE FROM articles_fts WHERE rowid = ?", (article_id,))
        raw_conn.commit()
    except Exception:
        pass


def get_article_by_slug(db: Session, slug: str) -> Optional[Article]:
    """按 slug 获取文章（含关联的 category 和 author）。"""
    return (
        db.query(Article)
        .options(joinedload(Article.category), joinedload(Article.author))
        .filter(Article.slug == slug)
        .first()
    )


def list_articles(
    db: Session,
    page: int = 1,
    page_size: int = 20,
    category_id: Optional[int] = None,
    status: Optional[str] = None,
    user_role: str = "customer",
) -> Tuple[List[Article], int]:
    """文章列表查询，根据角色过滤权限。

    - customer: 只能看 is_public=True AND status='published'
    - employee/admin: 可以看到所有文章
    """
    query = db.query(Article).options(
        joinedload(Article.category),
        joinedload(Article.author),
    )

    # Permission filtering based on role
    if user_role == "customer":
        query = query.filter(Article.is_public == True, Article.status == "published")

    # Optional filters
    if category_id is not None:
        query = query.filter(Article.category_id == category_id)
    if status is not None and user_role != "customer":
        query = query.filter(Article.status == status)

    total = query.count()
    articles = (
        query
        .order_by(Article.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return articles, total


def increment_view_count(db: Session, article: Article) -> None:
    """将文章的浏览数加 1。"""
    article.view_count += 1
    db.commit()
