from __future__ import annotations

from typing import Optional, List
from datetime import datetime

from pydantic import BaseModel, Field


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50, description="用户名")
    password: str = Field(..., min_length=6, max_length=128, description="密码")
    display_name: str = Field(..., min_length=1, max_length=100, description="显示名称")
    role: Optional[str] = Field(default="customer", description="角色（admin/employee/customer）")


class UserUpdate(BaseModel):
    display_name: Optional[str] = Field(default=None, min_length=1, max_length=100, description="显示名称")
    role: Optional[str] = Field(default=None, description="角色（admin/employee/customer）")
    is_active: Optional[bool] = Field(default=None, description="是否启用")
    password: Optional[str] = Field(default=None, min_length=6, max_length=128, description="新密码")


class UserResponse(BaseModel):
    id: int
    username: str
    display_name: str
    role: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UserListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[UserResponse]
