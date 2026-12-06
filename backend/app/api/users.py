from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import hash_password
from app.models.user import User, Role
from app.schemas.user import UserCreate, UserUpdate, UserResponse, UserCredentialResponse, RoleResponse, UserPagePermissionsUpdate
from app.api.deps import get_current_user, require_admin
from app.services.audit_service import audit_service

router = APIRouter(prefix="/users", tags=["Utilisateurs & Rôles"])

@router.get("", response_model=List[UserResponse])
def get_users(
    role_slug: Optional[str] = None,
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(User)
    if active_only:
        query = query.filter(User.active == True)
    if role_slug:
        query = query.join(Role).filter(Role.slug == role_slug)
    return query.order_by(User.first_name).all()

@router.get("/roles", response_model=List[RoleResponse])
def get_roles(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Role).all()

@router.get("/credentials", response_model=List[UserCredentialResponse])
def get_user_credentials(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Only Super Admin can view users' usernames and passwords."""
    if not current_user.role or current_user.role.slug != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès strictement réservé au Super Administrateur."
        )
    return db.query(User).order_by(User.id).all()

@router.post("", response_model=UserResponse)
def create_user(
    user_in: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    # Check email and username uniqueness
    if db.query(User).filter((User.username == user_in.username) | (User.email == user_in.email)).first():
        raise HTTPException(status_code=400, detail="Ce nom d'utilisateur ou cet email est déjà utilisé.")

    user = User(
        first_name=user_in.first_name,
        last_name=user_in.last_name,
        username=user_in.username,
        email=user_in.email,
        phone=user_in.phone,
        password_hash=hash_password(user_in.password),
        admin_visible_password=user_in.password,
        role_id=user_in.role_id,
        allowed_pages=user_in.allowed_pages,
        page_sections=user_in.page_sections,
        avatar=user_in.avatar,
        active=user_in.active
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    audit_service.log_audit(
        db=db,
        user=current_user,
        action_type="CREATE",
        entity_type="USER",
        entity_id=str(user.id),
        new_values={"username": user.username, "role_id": user.role_id}
    )

    return user

@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_in: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable.")

    # Only admin or user editing self
    if current_user.id != user.id and current_user.role.slug not in ("super_admin", "admin"):
        raise HTTPException(status_code=403, detail="Opération non autorisée.")

    if user_in.first_name is not None:
        user.first_name = user_in.first_name
    if user_in.last_name is not None:
        user.last_name = user_in.last_name
    if user_in.phone is not None:
        user.phone = user_in.phone
    if user_in.email is not None:
        user.email = user_in.email
    if user_in.avatar is not None:
        user.avatar = user_in.avatar
    if user_in.password:
        user.password_hash = hash_password(user_in.password)
        user.admin_visible_password = user_in.password

    if current_user.role.slug in ("super_admin", "admin"):
        if user_in.role_id is not None:
            user.role_id = user_in.role_id
        if user_in.active is not None:
            user.active = user_in.active
        if user_in.allowed_pages is not None:
            user.allowed_pages = user_in.allowed_pages
        if user_in.page_sections is not None:
            user.page_sections = user_in.page_sections

    db.commit()
    db.refresh(user)
    return user


@router.put("/{user_id}/permissions", response_model=UserResponse)
def update_user_page_permissions(
    user_id: int,
    payload: UserPagePermissionsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable.")
    user.allowed_pages = payload.allowed_pages
    user.page_sections = payload.page_sections
    db.commit()
    db.refresh(user)

    audit_service.log_audit(
        db=db,
        user=current_user,
        action_type="UPDATE",
        entity_type="USER_PERMISSIONS",
        entity_id=str(user.id),
        new_values={"allowed_pages": payload.allowed_pages, "page_sections": payload.page_sections},
    )
    return user
    return user

