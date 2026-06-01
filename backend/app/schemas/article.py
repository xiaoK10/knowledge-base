from __future__ import annotations

from typing import Optional, List
from datetime import datetime

from pydantic import BaseModel, Field


class ArticleCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200, description="文章标题")
    slug: Optional[str] = Field(default=None, max_length=200, description="文章标识（不填则自动生成）")
    content: str = Field(..., min_length=1, description="文章内容")
    category_id: int = Field(..., description="分类ID")
    is_public: bool = Field(default=True, description="是否公开")
    status: str = Field(default="published", description="状态（draft/published）")


class ArticleUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200, description="文章标题")
    slug: Optional[str] = Field(default=None, max_length=200, description="文章标识")
    content: Optional[str] = Field(default=None, min_length=1, description="文章内容")
    category_id: Optional[int] = Field(default=None, description="分类ID")
    is_public: Optional[bool] = Field(default=None, description="是否公开")
    status: Optional[str] = Field(default=None, description="状态（draft/published）")


class CategoryBrief(BaseModel):
    id: int
    name: str
    slug: str

    class Config:
        from_attributes = True


class AuthorBrief(BaseModel):
    id: int
    username: str
    display_name: str

    class Config:
        from_attributes = True


class ArticleListItem(BaseModel):
    id: int
    title: str
    slug: str
    excerpt: str = ""
    category: Optional[CategoryBrief] = None
    author: Optional[AuthorBrief] = None
    is_public: bool
    status: str
    view_count: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ArticleListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[ArticleListItem]


class ArticleDetailResponse(BaseModel):
    id: int
    title: str
    slug: str
    content: str
    category: Optional[CategoryBrief] = None
    author: Optional[AuthorBrief] = None
    is_public: bool
    status: str
    view_count: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
