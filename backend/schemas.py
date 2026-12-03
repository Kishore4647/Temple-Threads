from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    slug: Optional[str] = None
    product_line: str = Field(..., pattern="^(sarees|hair_clips)$")
    description: str = ""
    display_order: int = 0
    is_active: bool = True


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    slug: Optional[str] = None
    product_line: Optional[str] = Field(None, pattern="^(sarees|hair_clips)$")
    description: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None


class CategoryOut(CategoryBase):
    id: int
    slug: str
    product_count: int = 0

    class Config:
        from_attributes = True


class ProductImageIn(BaseModel):
    url: str
    sort_order: int = 0
    is_primary: bool = False


class ProductImageOut(ProductImageIn):
    id: int

    class Config:
        from_attributes = True


class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    slug: Optional[str] = None
    product_line: str = Field(..., pattern="^(sarees|hair_clips)$")
    category_id: int
    description: str = ""
    price: float = Field(..., gt=0)
    original_price: Optional[float] = None
    stock: int = Field(default=10, ge=0)
    fabric_or_material: str = ""
    care_instructions: str = ""
    badge_text: str = ""
    is_featured: bool = False
    is_bestseller: bool = False
    is_active: bool = True


class ProductCreate(ProductBase):
    images: List[ProductImageIn] = []


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    slug: Optional[str] = None
    product_line: Optional[str] = Field(None, pattern="^(sarees|hair_clips)$")
    category_id: Optional[int] = None
    description: Optional[str] = None
    price: Optional[float] = Field(None, gt=0)
    original_price: Optional[float] = None
    stock: Optional[int] = Field(None, ge=0)
    fabric_or_material: Optional[str] = None
    care_instructions: Optional[str] = None
    badge_text: Optional[str] = None
    is_featured: Optional[bool] = None
    is_bestseller: Optional[bool] = None
    is_active: Optional[bool] = None
    images: Optional[List[ProductImageIn]] = None


class ProductOut(ProductBase):
    id: int
    slug: str
    category_name: str = ""
    images: List[ProductImageOut] = []
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class OrderItemIn(BaseModel):
    product_id: int
    quantity: int = Field(..., ge=1, le=50)


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=150)
    customer_phone: str = Field(..., min_length=7, max_length=30)
    customer_email: str = ""
    shipping_address: str = Field(..., min_length=5)
    city: str = Field(..., min_length=2, max_length=100)
    pincode: str = Field(..., min_length=4, max_length=20)
    payment_method: str = Field(default="COD", pattern="^(COD|UPI)$")
    notes: str = ""
    items: List[OrderItemIn] = Field(..., min_length=1)


class OrderItemOut(BaseModel):
    id: int
    product_id: Optional[int] = None
    product_name: str
    product_image: str
    unit_price: float
    quantity: int
    line_total: float

    class Config:
        from_attributes = True


class OrderOut(BaseModel):
    id: int
    order_number: str
    customer_name: str
    customer_phone: str
    customer_email: str
    shipping_address: str
    city: str
    pincode: str
    payment_method: str
    status: str
    subtotal: float
    shipping_fee: float
    total: float
    notes: str
    created_at: datetime
    items: List[OrderItemOut] = []

    class Config:
        from_attributes = True


class OrderStatusUpdate(BaseModel):
    status: str = Field(
        ..., pattern="^(Pending|Confirmed|Packed|Shipped|Delivered|Cancelled)$"
    )


class StoreSettingsOut(BaseModel):
    store_name: str
    tagline: str
    announcement_text: str
    free_shipping_threshold: float
    shipping_fee: float
    whatsapp_number: str
    contact_email: str

    class Config:
        from_attributes = True


class StoreSettingsUpdate(BaseModel):
    store_name: Optional[str] = None
    tagline: Optional[str] = None
    announcement_text: Optional[str] = None
    free_shipping_threshold: Optional[float] = Field(None, ge=0)
    shipping_fee: Optional[float] = Field(None, ge=0)
    whatsapp_number: Optional[str] = None
    contact_email: Optional[str] = None
    admin_pin: Optional[str] = Field(None, min_length=4, max_length=30)


class AdminVerifyIn(BaseModel):
    pin: str
