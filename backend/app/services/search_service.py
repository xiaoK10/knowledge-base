from typing import Optional, List, Tuple

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import text

from app.models.article import Article


def search_articles(
    db: Session,
    keyword: str,
    user_role: str = "customer",
    page: int = 1,
    page_size: int = 20,
    category_id: Optional[int] = None,
) -> Tuple[List[Article], int]:
    """使用 FTS5 全文搜索文章，并根据角色过滤权限。

    - customer: 只能搜到 is_public=True AND status='published'
    - employee/admin: 可以搜到所有文章
    """
    # Escape special FTS5 characters
    safe_keyword = keyword.replace('"', '').replace("'", "")
    fts_query = f'"{safe_keyword}"'

    raw_conn = db.connection().connection.connection

    # Build the base FTS query
    base_sql = """
        SELECT a.id FROM articles a
        INNER JOIN articles_fts fts ON a.id = fts.rowid
        WHERE articles_fts MATCH ?
    """

    params = [fts_query]

    # Apply role-based permission filtering
    if user_role == "customer":
        base_sql += " AND a.is_public = 1 AND a.status = 'published'"

    if category_id is not None:
        base_sql += " AND a.category_id = ?"
        params.append(category_id)

    # Get total count
    count_sql = f"SELECT COUNT(*) FROM ({base_sql})"
    cursor = raw_conn.execute(count_sql, params)
    total = cursor.fetchone()[0]
    cursor.close()

    # Get paginated IDs
    data_sql = base_sql + " ORDER BY a.created_at DESC LIMIT ? OFFSET ?"
    params.extend([page_size, (page - 1) * page_size])
    cursor = raw_conn.execute(data_sql, params)
    matching_ids = [row[0] for row in cursor.fetchall()]
    cursor.close()

    if not matching_ids:
        return [], 0

    # Fetch full article objects with relationships
    articles = (
        db.query(Article)
        .options(joinedload(Article.category), joinedload(Article.author))
        .filter(Article.id.in_(matching_ids))
        .order_by(Article.created_at.desc())
        .all()
    )

    return articles, total
