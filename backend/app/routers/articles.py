from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.article import (
    ArticleCreate, ArticleUpdate, ArticleListItem, ArticleListResponse, ArticleDetailResponse,
    CategoryBrief, AuthorBrief,
)
from app.middleware.auth_middleware import get_current_employee, get_current_user
from app.services.article_service import (
    create_article, update_article, delete_article,
    get_article_by_slug, list_articles, increment_view_count,
)

router = APIRouter(prefix="/api/articles", tags=["文章管理"])


def _article_to_list_item(article) -> ArticleListItem:
    """将 Article ORM 对象转为列表项（含前200字符摘要）。"""
    excerpt = article.content[:200] if article.content else ""
    return ArticleListItem(
        id=article.id,
        title=article.title,
        slug=article.slug,
        excerpt=excerpt,
        category=CategoryBrief.model_validate(article.category) if article.category else None,
        author=AuthorBrief.model_validate(article.author) if article.author else None,
        is_public=article.is_public,
        status=article.status,
        view_count=article.view_count,
        created_at=article.created_at,
        updated_at=article.updated_at,
    )


def _get_user_role(user: Optional[User]) -> str:
    """获取用户角色字符串，未登录按 customer 对待。"""
    if user is None:
        return "customer"
    return user.role


@router.get("", response_model=ArticleListResponse, summary="文章列表")
def list_articles_route(
    page: int = Query(default=1, ge=1, description="页码"),
    page_size: int = Query(default=20, ge=1, le=100, description="每页数量"),
    category_id: Optional[int] = Query(default=None, description="分类ID筛选"),
    status: Optional[str] = Query(default=None, description="状态筛选（draft/published）"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """获取文章列表，根据用户角色自动过滤权限。

    - 未登录/customer: 仅看公开且已发布的文章
    - employee/admin: 可看全部文章
    """
    user_role = _get_user_role(current_user)

    articles, total = list_articles(
        db=db,
        page=page,
        page_size=page_size,
        category_id=category_id,
        status=status,
        user_role=user_role,
    )

    return ArticleListResponse(
        total=total,
        page=page,
        page_size=page_size,
        items=[_article_to_list_item(a) for a in articles],
    )


@router.get("/{slug}", response_model=ArticleDetailResponse, summary="文章详情")
def get_article(
    slug: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """获取文章详情，根据角色过滤权限，自动增加浏览数。"""
    article = get_article_by_slug(db, slug)
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="文章不存在",
        )

    user_role = _get_user_role(current_user)

    # Permission check for customer
    if user_role == "customer":
        if not article.is_public or article.status != "published":
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="文章不存在",
            )

    # Increment view count
    increment_view_count(db, article)

    return ArticleDetailResponse(
        id=article.id,
        title=article.title,
        slug=article.slug,
        content=article.content,
        category=CategoryBrief.model_validate(article.category) if article.category else None,
        author=AuthorBrief.model_validate(article.author) if article.author else None,
        is_public=article.is_public,
        status=article.status,
        view_count=article.view_count,
        created_at=article.created_at,
        updated_at=article.updated_at,
    )


@router.post("", response_model=ArticleDetailResponse, status_code=status.HTTP_201_CREATED, summary="创建文章")
def create_article_route(
    data: ArticleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_employee),
):
    """创建新文章（需要员工及以上权限）。"""
    # Check slug uniqueness if provided
    from app.models.article import Article as ArticleModel
    from app.models.category import Category
    import re

    # Validate category exists
    category = db.query(Category).filter(Category.id == data.category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="分类不存在",
        )

    # Generate slug if not provided
    if data.slug:
        existing = db.query(ArticleModel).filter(ArticleModel.slug == data.slug).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="文章标识已存在",
            )

    article = create_article(db, data, current_user.id)

    return ArticleDetailResponse(
        id=article.id,
        title=article.title,
        slug=article.slug,
        content=article.content,
        category=CategoryBrief.model_validate(article.category) if article.category else None,
        author=AuthorBrief.model_validate(article.author) if article.author else None,
        is_public=article.is_public,
        status=article.status,
        view_count=article.view_count,
        created_at=article.created_at,
        updated_at=article.updated_at,
    )


@router.put("/{slug}", response_model=ArticleDetailResponse, summary="更新文章")
def update_article_route(
    slug: str,
    data: ArticleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_employee),
):
    """更新文章（需要员工及以上权限）。"""
    article = get_article_by_slug(db, slug)
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="文章不存在",
        )

    # Check slug uniqueness if new slug provided
    from app.models.article import Article as ArticleModel
    if data.slug and data.slug != slug:
        existing = db.query(ArticleModel).filter(ArticleModel.slug == data.slug).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="文章标识已存在",
            )

    # Validate category if changed
    if data.category_id is not None:
        from app.models.category import Category
        category = db.query(Category).filter(Category.id == data.category_id).first()
        if not category:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="分类不存在",
            )

    article = update_article(db, article, data)

    return ArticleDetailResponse(
        id=article.id,
        title=article.title,
        slug=article.slug,
        content=article.content,
        category=CategoryBrief.model_validate(article.category) if article.category else None,
        author=AuthorBrief.model_validate(article.author) if article.author else None,
        is_public=article.is_public,
        status=article.status,
        view_count=article.view_count,
        created_at=article.created_at,
        updated_at=article.updated_at,
    )


@router.delete("/{slug}", summary="删除文章")
def delete_article_route(
    slug: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_employee),
):
    """删除文章（需要员工及以上权限）。"""
    article = get_article_by_slug(db, slug)
    if not article:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="文章不存在",
        )

    delete_article(db, article)

    return {"detail": "文章已删除"}
