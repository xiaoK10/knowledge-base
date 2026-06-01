from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryUpdate, CategoryResponse
from app.middleware.auth_middleware import get_current_employee, get_current_admin
from app.services.category_service import get_category_tree, get_category_with_count

router = APIRouter(prefix="/api/categories", tags=["分类管理"])


@router.get("", summary="获取分类树")
def list_categories(db: Session = Depends(get_db)):
    """获取完整的分类树形结构（公开接口）。"""
    tree = get_category_tree(db)
    return {"items": tree}


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED, summary="创建分类")
def create_category(
    data: CategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_employee),
):
    """创建新分类（需要员工及以上权限）。"""
    # Check uniqueness
    existing_name = db.query(Category).filter(Category.name == data.name).first()
    if existing_name:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="分类名称已存在",
        )
    existing_slug = db.query(Category).filter(Category.slug == data.slug).first()
    if existing_slug:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="分类标识已存在",
        )

    # Validate parent_id
    if data.parent_id is not None:
        parent = db.query(Category).filter(Category.id == data.parent_id).first()
        if not parent:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="父分类不存在",
            )

    category = Category(
        name=data.name,
        slug=data.slug,
        description=data.description,
        parent_id=data.parent_id,
        sort_order=data.sort_order,
    )
    db.add(category)
    db.commit()
    db.refresh(category)

    return CategoryResponse(
        id=category.id,
        name=category.name,
        slug=category.slug,
        description=category.description,
        parent_id=category.parent_id,
        sort_order=category.sort_order,
        article_count=0,
        created_at=category.created_at,
    )


@router.put("/{category_id}", response_model=CategoryResponse, summary="更新分类")
def update_category(
    category_id: int,
    data: CategoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_employee),
):
    """更新分类（需要员工及以上权限）。"""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="分类不存在",
        )

    update_data = data.model_dump(exclude_unset=True)

    # Check uniqueness if name/slug changed
    if "name" in update_data and update_data["name"] != category.name:
        existing = db.query(Category).filter(Category.name == update_data["name"]).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="分类名称已存在",
            )
    if "slug" in update_data and update_data["slug"] != category.slug:
        existing = db.query(Category).filter(Category.slug == update_data["slug"]).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="分类标识已存在",
            )

    # Validate parent_id
    if "parent_id" in update_data and update_data["parent_id"] is not None:
        parent = db.query(Category).filter(Category.id == update_data["parent_id"]).first()
        if not parent:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="父分类不存在",
            )
        # Prevent circular reference
        if update_data["parent_id"] == category_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="父分类不能是自己",
            )

    for key, value in update_data.items():
        setattr(category, key, value)

    db.commit()
    db.refresh(category)

    return CategoryResponse(
        id=category.id,
        name=category.name,
        slug=category.slug,
        description=category.description,
        parent_id=category.parent_id,
        sort_order=category.sort_order,
        article_count=0,
        created_at=category.created_at,
    )


@router.delete("/{category_id}", summary="删除分类")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """删除分类（需要管理员权限）。"""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="分类不存在",
        )

    # Check if category has child categories
    children = db.query(Category).filter(Category.parent_id == category_id).first()
    if children:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="该分类下存在子分类，请先删除子分类",
        )

    db.delete(category)
    db.commit()

    return {"detail": "分类已删除"}
