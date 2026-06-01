from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.article import ArticleListResponse, ArticleListItem, CategoryBrief, AuthorBrief
from app.middleware.auth_middleware import get_current_user
from app.services.search_service import search_articles

router = APIRouter(prefix="/api/search", tags=["全文搜索"])


def _get_user_role(user: Optional[User]) -> str:
    if user is None:
        return "customer"
    return user.role


@router.get("", response_model=ArticleListResponse, summary="全文搜索")
def search_articles_route(
    q: str = Query(..., min_length=1, description="搜索关键词"),
    page: int = Query(default=1, ge=1, description="页码"),
    page_size: int = Query(default=20, ge=1, le=100, description="每页数量"),
    category_id: Optional[int] = Query(default=None, description="分类ID筛选"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """使用 FTS5 全文搜索文章，根据用户角色自动过滤。

    - 未登录/customer: 仅搜索公开且已发布的文章
    - employee/admin: 可搜索全部文章
    """
    user_role = _get_user_role(current_user)

    articles, total = search_articles(
        db=db,
        keyword=q,
        user_role=user_role,
        page=page,
        page_size=page_size,
        category_id=category_id,
    )

    def _to_item(a):
        excerpt = a.content[:200] if a.content else ""
        return ArticleListItem(
            id=a.id,
            title=a.title,
            slug=a.slug,
            excerpt=excerpt,
            category=CategoryBrief.model_validate(a.category) if a.category else None,
            author=AuthorBrief.model_validate(a.author) if a.author else None,
            is_public=a.is_public,
            status=a.status,
            view_count=a.view_count,
            created_at=a.created_at,
            updated_at=a.updated_at,
        )

    return ArticleListResponse(
        total=total,
        page=page,
        page_size=page_size,
        items=[_to_item(a) for a in articles],
    )
