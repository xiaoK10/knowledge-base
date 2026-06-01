from typing import List, Dict, Optional

from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.category import Category
from app.models.article import Article


def get_category_tree(db: Session) -> List[Dict]:
    """返回嵌套的树形分类结构。"""
    all_categories = db.query(Category).order_by(Category.sort_order).all()

    # Build article_count mapping
    count_map = dict(
        db.query(
            Article.category_id,
            func.count(Article.id).label("cnt")
        )
        .group_by(Article.category_id)
        .all()
    )

    # Convert to dicts with counts
    cat_dicts = {}
    for cat in all_categories:
        cat_dicts[cat.id] = {
            "id": cat.id,
            "name": cat.name,
            "slug": cat.slug,
            "description": cat.description,
            "parent_id": cat.parent_id,
            "sort_order": cat.sort_order,
            "article_count": count_map.get(cat.id, 0),
            "created_at": cat.created_at,
            "children": [],
        }

    # Build tree
    tree = []
    for cat in all_categories:
        node = cat_dicts[cat.id]
        if cat.parent_id is None:
            tree.append(node)
        else:
            parent = cat_dicts.get(cat.parent_id)
            if parent is not None:
                parent["children"].append(node)

    return tree


def get_category_with_count(db: Session) -> List[Dict]:
    """返回所有分类及各自的文章数量（扁平列表）。"""
    categories = db.query(Category).order_by(Category.sort_order).all()

    count_map = dict(
        db.query(
            Article.category_id,
            func.count(Article.id).label("cnt")
        )
        .group_by(Article.category_id)
        .all()
    )

    result = []
    for cat in categories:
        result.append({
            "id": cat.id,
            "name": cat.name,
            "slug": cat.slug,
            "description": cat.description,
            "parent_id": cat.parent_id,
            "sort_order": cat.sort_order,
            "article_count": count_map.get(cat.id, 0),
            "created_at": cat.created_at,
        })

    return result
