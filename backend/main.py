import os
import re
import uuid
from contextlib import asynccontextmanager
from typing import List, Optional

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from database import Base, SessionLocal, engine, get_db
from models import Category, Order, OrderItem, Product, ProductImage, StoreSettings
from schemas import (
    AdminVerifyIn,
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    OrderCreate,
    OrderOut,
    OrderStatusUpdate,
    ProductCreate,
    ProductOut,
    ProductUpdate,
    StoreSettingsOut,
    StoreSettingsUpdate,
)
from seed import seed_database, slugify

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
UPLOAD_DIR = "/tmp/uploads" if os.getenv("VERCEL") else os.path.join(STATIC_DIR, "uploads")
try:
    os.makedirs(UPLOAD_DIR, exist_ok=True)
except OSError:
    pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Temple Threads API",
    description="E-commerce backend for Temple Threads (Handcrafted Hair Flower Clips & Heritage Sarees)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


def unique_slug(db: Session, model, base_text: str, exclude_id: Optional[int] = None) -> str:
    base = slugify(base_text)
    candidate = base
    counter = 1
    while True:
        q = db.query(model).filter(model.slug == candidate)
        if exclude_id is not None:
            q = q.filter(model.id != exclude_id)
        if not q.first():
            return candidate
        counter += 1
        candidate = f"{base}-{counter}"


def serialize_product(p: Product) -> ProductOut:
    return ProductOut(
        id=p.id,
        name=p.name,
        slug=p.slug,
        product_line=p.product_line,
        category_id=p.category_id,
        category_name=p.category.name if p.category else "",
        description=p.description or "",
        price=p.price,
        original_price=p.original_price,
        stock=p.stock,
        fabric_or_material=p.fabric_or_material or "",
        care_instructions=p.care_instructions or "",
        badge_text=p.badge_text or "",
        is_featured=p.is_featured,
        is_bestseller=p.is_bestseller,
        is_active=p.is_active,
        created_at=p.created_at,
        images=[
            {
                "id": img.id,
                "url": img.url,
                "sort_order": img.sort_order,
                "is_primary": img.is_primary,
            }
            for img in sorted(p.images, key=lambda x: x.sort_order)
        ],
    )


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "temple-threads"}


@app.get("/api/settings", response_model=StoreSettingsOut)
def get_settings(db: Session = Depends(get_db)):
    s = db.query(StoreSettings).first()
    if not s:
        s = StoreSettings()
        db.add(s)
        db.commit()
        db.refresh(s)
    return s


# ---------------- Categories ----------------
@app.get("/api/categories", response_model=List[CategoryOut])
def list_categories(
    product_line: Optional[str] = Query(None),
    active_only: bool = Query(True),
    db: Session = Depends(get_db),
):
    q = db.query(Category)
    if product_line:
        q = q.filter(Category.product_line == product_line)
    if active_only:
        q = q.filter(Category.is_active == True)  # noqa: E712
    cats = q.order_by(Category.product_line, Category.display_order, Category.id).all()

    counts = dict(
        db.query(Product.category_id, func.count(Product.id))
        .filter(Product.is_active == True)  # noqa: E712
        .group_by(Product.category_id)
        .all()
    )
    return [
        CategoryOut(
            id=c.id,
            name=c.name,
            slug=c.slug,
            product_line=c.product_line,
            description=c.description or "",
            display_order=c.display_order,
            is_active=c.is_active,
            product_count=counts.get(c.id, 0),
        )
        for c in cats
    ]


@app.post("/api/admin/categories", response_model=CategoryOut)
def create_category(payload: CategoryCreate, db: Session = Depends(get_db)):
    slug = unique_slug(db, Category, payload.slug or payload.name)
    cat = Category(
        name=payload.name.strip(),
        slug=slug,
        product_line=payload.product_line,
        description=payload.description.strip(),
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategoryOut(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        product_line=cat.product_line,
        description=cat.description or "",
        display_order=cat.display_order,
        is_active=cat.is_active,
        product_count=0,
    )


@app.put("/api/admin/categories/{category_id}", response_model=CategoryOut)
def update_category(category_id: int, payload: CategoryUpdate, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    data = payload.model_dump(exclude_unset=True)
    if "slug" in data and data["slug"]:
        data["slug"] = unique_slug(db, Category, data["slug"], exclude_id=category_id)
    elif "name" in data and data["name"] and not payload.slug:
        data["slug"] = unique_slug(db, Category, data["name"], exclude_id=category_id)
    for k, v in data.items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    count = db.query(Product).filter(Product.category_id == cat.id, Product.is_active == True).count()  # noqa: E712
    return CategoryOut(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        product_line=cat.product_line,
        description=cat.description or "",
        display_order=cat.display_order,
        is_active=cat.is_active,
        product_count=count,
    )


@app.delete("/api/admin/categories/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    prod_count = db.query(Product).filter(Product.category_id == category_id).count()
    if prod_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete category with {prod_count} existing product(s). Reassign or delete those products first.",
        )
    db.delete(cat)
    db.commit()
    return {"deleted": True, "id": category_id}


# ---------------- Products ----------------
@app.get("/api/products", response_model=List[ProductOut])
def list_products(
    product_line: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    featured: Optional[bool] = Query(None),
    bestseller: Optional[bool] = Query(None),
    active_only: bool = Query(True),
    db: Session = Depends(get_db),
):
    q = db.query(Product).options(joinedload(Product.images), joinedload(Product.category))
    if active_only:
        q = q.filter(Product.is_active == True)  # noqa: E712
    if product_line:
        q = q.filter(Product.product_line == product_line)
    if category_id:
        q = q.filter(Product.category_id == category_id)
    if featured is not None:
        q = q.filter(Product.is_featured == featured)
    if bestseller is not None:
        q = q.filter(Product.is_bestseller == bestseller)
    if search:
        term = f"%{search.strip()}%"
        q = q.filter(
            (Product.name.ilike(term))
            | (Product.description.ilike(term))
            | (Product.fabric_or_material.ilike(term))
        )
    products = q.order_by(Product.is_featured.desc(), Product.id.desc()).all()
    return [serialize_product(p) for p in products]


@app.get("/api/products/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = (
        db.query(Product)
        .options(joinedload(Product.images), joinedload(Product.category))
        .filter(Product.id == product_id)
        .first()
    )
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return serialize_product(p)


@app.post("/api/admin/products", response_model=ProductOut)
def create_product(payload: ProductCreate, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=400, detail="Invalid category_id")

    slug = unique_slug(db, Product, payload.slug or payload.name)
    prod = Product(
        name=payload.name.strip(),
        slug=slug,
        product_line=payload.product_line,
        category_id=payload.category_id,
        description=payload.description.strip(),
        price=payload.price,
        original_price=payload.original_price,
        stock=payload.stock,
        fabric_or_material=payload.fabric_or_material.strip(),
        care_instructions=payload.care_instructions.strip(),
        badge_text=payload.badge_text.strip(),
        is_featured=payload.is_featured,
        is_bestseller=payload.is_bestseller,
        is_active=payload.is_active,
    )
    db.add(prod)
    db.flush()

    for idx, img in enumerate(payload.images):
        db.add(
            ProductImage(
                product_id=prod.id,
                url=img.url,
                sort_order=img.sort_order if img.sort_order is not None else idx,
                is_primary=img.is_primary or (idx == 0),
            )
        )

    db.commit()
    db.refresh(prod)
    return get_product(prod.id, db)


@app.put("/api/admin/products/{product_id}", response_model=ProductOut)
def update_product(product_id: int, payload: ProductUpdate, db: Session = Depends(get_db)):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")

    data = payload.model_dump(exclude_unset=True)
    images_data = data.pop("images", None)

    if "category_id" in data:
        cat = db.query(Category).filter(Category.id == data["category_id"]).first()
        if not cat:
            raise HTTPException(status_code=400, detail="Invalid category_id")

    if "slug" in data and data["slug"]:
        data["slug"] = unique_slug(db, Product, data["slug"], exclude_id=product_id)
    elif "name" in data and data["name"] and not payload.slug:
        data["slug"] = unique_slug(db, Product, data["name"], exclude_id=product_id)

    for k, v in data.items():
        setattr(prod, k, v)

    if images_data is not None:
        db.query(ProductImage).filter(ProductImage.product_id == product_id).delete()
        for idx, img in enumerate(images_data):
            db.add(
                ProductImage(
                    product_id=product_id,
                    url=img["url"],
                    sort_order=img.get("sort_order", idx),
                    is_primary=img.get("is_primary", idx == 0),
                )
            )

    db.commit()
    return get_product(product_id, db)


@app.delete("/api/admin/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(prod)
    db.commit()
    return {"deleted": True, "id": product_id}


# ---------------- Image Upload ----------------
@app.post("/api/admin/upload")
async def upload_image(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename or "image.jpg")[1].lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        raise HTTPException(status_code=400, detail="Unsupported image format")
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = os.path.join(UPLOAD_DIR, filename)
    content = await file.read()
    with open(dest, "wb") as f:
        f.write(content)
    return {"url": f"/static/uploads/{filename}"}


# ---------------- Orders ----------------
@app.post("/api/orders", response_model=OrderOut)
def create_order(payload: OrderCreate, db: Session = Depends(get_db)):
    settings = db.query(StoreSettings).first()
    free_threshold = settings.free_shipping_threshold if settings else 999.0
    base_shipping = settings.shipping_fee if settings else 79.0

    subtotal = 0.0
    order_items = []
    for item in payload.items:
        prod = (
            db.query(Product)
            .options(joinedload(Product.images))
            .filter(Product.id == item.product_id, Product.is_active == True)  # noqa: E712
            .first()
        )
        if not prod:
            raise HTTPException(status_code=400, detail=f"Product #{item.product_id} is unavailable")
        if prod.stock < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Only {prod.stock} unit(s) left for {prod.name}",
            )
        prod.stock -= item.quantity
        line_total = round(prod.price * item.quantity, 2)
        subtotal += line_total
        primary_img = ""
        if prod.images:
            imgs = sorted(prod.images, key=lambda x: x.sort_order)
            primary_img = imgs[0].url
        order_items.append(
            OrderItem(
                product_id=prod.id,
                product_name=prod.name,
                product_image=primary_img,
                unit_price=prod.price,
                quantity=item.quantity,
                line_total=line_total,
            )
        )

    shipping_fee = 0.0 if subtotal >= free_threshold else base_shipping
    total = round(subtotal + shipping_fee, 2)
    order_number = f"TT-{uuid.uuid4().hex[:6].upper()}"

    order = Order(
        order_number=order_number,
        customer_name=payload.customer_name.strip(),
        customer_phone=payload.customer_phone.strip(),
        customer_email=payload.customer_email.strip(),
        shipping_address=payload.shipping_address.strip(),
        city=payload.city.strip(),
        pincode=payload.pincode.strip(),
        payment_method=payload.payment_method,
        status="Pending",
        subtotal=round(subtotal, 2),
        shipping_fee=shipping_fee,
        total=total,
        notes=payload.notes.strip(),
        items=order_items,
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


@app.get("/api/orders/{order_number}", response_model=OrderOut)
def get_order_by_number(order_number: str, db: Session = Depends(get_db)):
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.order_number == order_number)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@app.get("/api/admin/orders", response_model=List[OrderOut])
def list_orders(db: Session = Depends(get_db)):
    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .order_by(Order.created_at.desc())
        .all()
    )


@app.patch("/api/admin/orders/{order_id}/status", response_model=OrderOut)
def update_order_status(order_id: int, payload: OrderStatusUpdate, db: Session = Depends(get_db)):
    order = db.query(Order).options(joinedload(Order.items)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = payload.status
    db.commit()
    db.refresh(order)
    return order


# ---------------- Admin Settings & Stats ----------------
@app.put("/api/admin/settings", response_model=StoreSettingsOut)
def update_settings(payload: StoreSettingsUpdate, db: Session = Depends(get_db)):
    s = db.query(StoreSettings).first()
    if not s:
        s = StoreSettings()
        db.add(s)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    return s


@app.post("/api/admin/verify")
def verify_admin(payload: AdminVerifyIn, db: Session = Depends(get_db)):
    s = db.query(StoreSettings).first()
    expected = s.admin_pin if s else "1234"
    if payload.pin != expected:
        raise HTTPException(status_code=401, detail="Incorrect Admin PIN")
    return {"verified": True}


@app.get("/api/admin/stats")
def admin_stats(db: Session = Depends(get_db)):
    total_products = db.query(Product).count()
    active_products = db.query(Product).filter(Product.is_active == True).count()  # noqa: E712
    total_categories = db.query(Category).count()
    total_orders = db.query(Order).count()
    pending_orders = db.query(Order).filter(Order.status == "Pending").count()
    revenue = (
        db.query(func.coalesce(func.sum(Order.total), 0.0))
        .filter(Order.status != "Cancelled")
        .scalar()
    )
    low_stock = db.query(Product).filter(Product.stock <= 5, Product.is_active == True).count()  # noqa: E712
    return {
        "total_products": total_products,
        "active_products": active_products,
        "total_categories": total_categories,
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "revenue": round(float(revenue or 0.0), 2),
        "low_stock": low_stock,
    }
