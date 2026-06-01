from __future__ import annotations

from typing import Optional, List
from datetime import datetime

from pydantic import BaseModel, Field


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="分类名称")
    slug: str = Field(..., min_length=1, max_length=100, description="分类标识")
    description: Optional[str] = Field(default=None, description="分类描述")
    parent_id: Optional[int] = Field(default=None, description="父分类ID")
    sort_order: int = Field(default=0, description="排序序号")


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100, description="分类名称")
    slug: Optional[str] = Field(default=None, min_length=1, max_length=100, description="分类标识")
    description: Optional[str] = Field(default=None, description="分类描述")
    parent_id: Optional[int] = Field(default=None, description="父分类ID")
    sort_order: Optional[int] = Field(default=None, description="排序序号")


class CategoryResponse(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    parent_id: Optional[int] = None
    sort_order: int
    article_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class CategoryTreeResponse(CategoryResponse):
    children: List[CategoryTreeResponse] = []
