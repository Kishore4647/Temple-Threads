import re
from sqlalchemy.orm import Session
from models import Category, Product, ProductImage, StoreSettings


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "item"


def seed_database(db: Session):
    # 1. Store settings
    if not db.query(StoreSettings).first():
        db.add(
            StoreSettings(
                store_name="Temple Threads",
                tagline="Handcrafted Hair Florals & Heritage Sarees",
                announcement_text="Free shipping on orders above ₹999 • Handcrafted with love in India",
                free_shipping_threshold=999.0,
                shipping_fee=79.0,
                whatsapp_number="+91 98765 43210",
                contact_email="care@templethreads.in",
                admin_pin="1234",
            )
        )
        db.commit()

    # Only seed categories & products if empty
    if db.query(Category).count() > 0:
        return

    categories_data = [
        # Sarees
        {
            "name": "Maharaja Silk Saree",
            "slug": "maharaja-silk-saree",
            "product_line": "sarees",
            "description": "Opulent royal-court silk sarees with heavy gold zari & brocade borders.",
            "display_order": 1,
        },
        {
            "name": "Kanjivaram Silk Saree",
            "slug": "kanjivaram-silk-saree",
            "product_line": "sarees",
            "description": "Pure mulberry silk drapes woven in Kanchipuram with temple korvai borders.",
            "display_order": 2,
        },
        {
            "name": "Office Wear Sarees",
            "slug": "office-wear-sarees",
            "product_line": "sarees",
            "description": "Breathable cotton, linen & Chanderi drapes tailored for effortless workday grace.",
            "display_order": 3,
        },
        {
            "name": "Banarasi Silk Saree",
            "slug": "banarasi-silk-saree",
            "product_line": "sarees",
            "description": "Heritage Varanasi katan silk with intricate jangla and kadhua motifs.",
            "display_order": 4,
        },
        {
            "name": "Paithani & Patola",
            "slug": "paithani-patola",
            "product_line": "sarees",
            "description": "Heirloom weaves featuring peacock pallus and geometric double-ikat artistry.",
            "display_order": 5,
        },
        {
            "name": "Mysore & Organza Sarees",
            "slug": "mysore-organza-sarees",
            "product_line": "sarees",
            "description": "Lustrous, feather-light drapes with minimalist golden borders for festive evenings.",
            "display_order": 6,
        },
        # Hair Clips
        {
            "name": "Bridal Flower Clips",
            "slug": "bridal-flower-clips",
            "product_line": "hair_clips",
            "description": "Lush handmade floral hairpins & bun clips crafted for weddings and muhurthams.",
            "display_order": 1,
        },
        {
            "name": "Temple & Festive Clips",
            "slug": "temple-festive-clips",
            "product_line": "hair_clips",
            "description": "Traditional jasmine, rose & gold-accented clips for pujas and celebrations.",
            "display_order": 2,
        },
        {
            "name": "Everyday Designer Clips",
            "slug": "everyday-designer-clips",
            "product_line": "hair_clips",
            "description": "Lightweight handcrafted floral barrettes & claw clips for daily ethnic chic.",
            "display_order": 3,
        },
    ]

    cat_map = {}
    for c in categories_data:
        cat = Category(**c, is_active=True)
        db.add(cat)
        db.flush()
        cat_map[c["slug"]] = cat.id

    products_data = [
        # --- Handcrafted Hair Flower Clips (using demo_images) ---
        {
            "name": "Mogra & Gold Pearl Bridal Hair Clip",
            "slug": "mogra-gold-pearl-bridal-hair-clip",
            "product_line": "hair_clips",
            "category_id": cat_map["bridal-flower-clips"],
            "description": "Hand-wired faux mogra buds accented with antique gold beads and pearl drops. Ideal for bridal buns, half-up braids, and temple visits.",
            "price": 449.0,
            "original_price": 599.0,
            "stock": 18,
            "fabric_or_material": "Silk fabric petals, brass wire, faux pearls",
            "care_instructions": "Store in the provided keepsake box away from moisture and perfume.",
            "badge_text": "Handmade",
            "is_featured": True,
            "is_bestseller": True,
            "images": [
                "/static/flowers/flower1.jpg",
                "/static/flowers/flower1_1.jpg",
            ],
        },
        {
            "name": "Temple Lotus & Jasmine Hair Pin Set",
            "slug": "temple-lotus-jasmine-hair-pin-set",
            "product_line": "hair_clips",
            "category_id": cat_map["temple-festive-clips"],
            "description": "Our signature handcrafted floral clip inspired by South Indian temple traditions. Features layered petals with a secure alligator grip.",
            "price": 549.0,
            "original_price": 749.0,
            "stock": 14,
            "fabric_or_material": "Hand-dyed foam & silk petals, antique gold clasp",
            "care_instructions": "Gently dust with a dry soft brush; keep away from direct water.",
            "badge_text": "Bestseller",
            "is_featured": True,
            "is_bestseller": True,
            "images": [
                "/static/flowers/flower2.jpg",
                "/static/flowers/flower2_1.jpg",
                "/static/flowers/flower2_2.jpg",
                "/static/flowers/flower2_3.jpg",
            ],
        },
        {
            "name": "Crimson Rose & Gold Zari Hair Clip",
            "slug": "crimson-rose-gold-zari-hair-clip",
            "product_line": "hair_clips",
            "category_id": cat_map["bridal-flower-clips"],
            "description": "Rich velvety petals paired with delicate golden shimmer leaves, handmade at home for festive sarees and reception looks.",
            "price": 399.0,
            "original_price": 520.0,
            "stock": 22,
            "fabric_or_material": "Velvet ribbon, metallic zari thread, steel clip",
            "care_instructions": "Keep flat in box when not in use to preserve petal shape.",
            "badge_text": "Festive Pick",
            "is_featured": False,
            "is_bestseller": True,
            "images": [
                "/static/flowers/flower3.jpg",
                "/static/flowers/flower3_1.jpg",
            ],
        },
        {
            "name": "Pastel Blossom Everyday Hair Barrette",
            "slug": "pastel-blossom-everyday-hair-barrette",
            "product_line": "hair_clips",
            "category_id": cat_map["everyday-designer-clips"],
            "description": "Feather-light pastel floral barrette crafted for effortless everyday styling with cotton, linen, or office-wear sarees.",
            "price": 299.0,
            "original_price": 399.0,
            "stock": 25,
            "fabric_or_material": "Organza petals, resin center, French barrette clasp",
            "care_instructions": "Wipe clasp dry after use; store in a cool dry pouch.",
            "badge_text": "Lightweight",
            "is_featured": True,
            "is_bestseller": False,
            "images": [
                "/static/flowers/flower4.jpg",
                "/static/flowers/flower4_1.jpg",
                "/static/flowers/flower4_2.jpg",
            ],
        },
        {
            "name": "Marigold & Ivory Gajra Bun Clip",
            "slug": "marigold-ivory-gajra-bun-clip",
            "product_line": "hair_clips",
            "category_id": cat_map["temple-festive-clips"],
            "description": "Vibrant festive floral cluster handcrafted to wrap around low buns or side-swept waves for Haldi, Navratri, and pujas.",
            "price": 479.0,
            "original_price": 649.0,
            "stock": 16,
            "fabric_or_material": "Artisan fabric blossoms, flexible brass base",
            "care_instructions": "Avoid crushing petals; store upright or in box.",
            "badge_text": "Puja Special",
            "is_featured": False,
            "is_bestseller": True,
            "images": [
                "/static/flowers/flower5.jpg",
                "/static/flowers/flower5_1.jpg",
                "/static/flowers/flower5_2.jpg",
            ],
        },
        {
            "name": "Royal Kundan & Floral Designer Clip",
            "slug": "royal-kundan-floral-designer-clip",
            "product_line": "hair_clips",
            "category_id": cat_map["bridal-flower-clips"],
            "description": "Statement handcrafted hair accessory blending delicate blossoms with kundan-inspired gold accents for grand occasions.",
            "price": 599.0,
            "original_price": 799.0,
            "stock": 12,
            "fabric_or_material": "Silk petals, kundan stones, gold-plated alloy",
            "care_instructions": "Keep away from sprays and moisture; wipe gently with microfiber.",
            "badge_text": "Limited",
            "is_featured": True,
            "is_bestseller": False,
            "images": [
                "/static/flowers/flower6.jpg",
                "/static/flowers/flower6_1.jpg",
                "/static/flowers/flower6_2.jpg",
            ],
        },
        {
            "name": "Petite Daisy & Pearl Hair Clip",
            "slug": "petite-daisy-pearl-hair-clip",
            "product_line": "hair_clips",
            "category_id": cat_map["everyday-designer-clips"],
            "description": "Dainty handcrafted flower clip with subtle pearl centres — ideal for pinning side locks or gifting.",
            "price": 249.0,
            "original_price": 349.0,
            "stock": 30,
            "fabric_or_material": "Satin petals, pearl beads, non-slip clip",
            "care_instructions": "Store in dry pouch away from direct sunlight.",
            "badge_text": "Value Pick",
            "is_featured": False,
            "is_bestseller": True,
            "images": [
                "/static/flowers/flower7.jpg",
                "/static/flowers/flower7_1.jpg",
                "/static/flowers/flower7_2.jpg",
            ],
        },
        # --- Sarees (using downloaded saree images) ---
        {
            "name": "Temple Emerald & Gold Kanjivaram Silk Saree",
            "slug": "temple-emerald-gold-kanjivaram-silk-saree",
            "product_line": "sarees",
            "category_id": cat_map["kanjivaram-silk-saree"],
            "description": "Pure mulberry Kanjivaram silk in deep temple green with rich antique gold korvai border and traditional gopuram motifs. Includes unstitched blouse piece.",
            "price": 8999.0,
            "original_price": 11499.0,
            "stock": 6,
            "fabric_or_material": "100% Pure Mulberry Kanjivaram Silk with Zari",
            "care_instructions": "Dry clean only. Fold in muslin cloth and refold every 3 months.",
            "badge_text": "Signature",
            "is_featured": True,
            "is_bestseller": True,
            "images": [
                "/static/sarees/kanjivaram_1.jpg",
                "/static/sarees/kanjivaram_2.jpg",
            ],
        },
        {
            "name": "Royal Maharaja Zari Brocade Silk Saree",
            "slug": "royal-maharaja-zari-brocade-silk-saree",
            "product_line": "sarees",
            "category_id": cat_map["maharaja-silk-saree"],
            "description": "Inspired by royal court weaves, this Maharaja silk saree features dense antique gold brocade work, rich pallu tassels, and regal drape.",
            "price": 10499.0,
            "original_price": 13500.0,
            "stock": 5,
            "fabric_or_material": "Heavy Maharaja Katan Silk & Gold Zari",
            "care_instructions": "Dry clean only. Store in breathable cotton saree bag.",
            "badge_text": "Royal Weave",
            "is_featured": True,
            "is_bestseller": True,
            "images": [
                "/static/sarees/maharaja_2.jpg",
                "/static/sarees/maharaja_1.jpg",
            ],
        },
        {
            "name": "Kashi Heritage Banarasi Katan Silk Saree",
            "slug": "kashi-heritage-banarasi-katan-silk-saree",
            "product_line": "sarees",
            "category_id": cat_map["banarasi-silk-saree"],
            "description": "Handwoven Banarasi katan silk adorned with timeless jangla floral vines and a luminous zari pallu for weddings and festivals.",
            "price": 7499.0,
            "original_price": 9499.0,
            "stock": 8,
            "fabric_or_material": "Pure Banarasi Katan Silk",
            "care_instructions": "Dry clean only. Iron on low heat on reverse side.",
            "badge_text": "Heirloom",
            "is_featured": True,
            "is_bestseller": False,
            "images": [
                "/static/sarees/maharaja_1.jpg",
                "/static/sarees/kanjivaram_2.jpg",
            ],
        },
        {
            "name": "Manamedu Handloom Cotton Office Wear Saree",
            "slug": "manamedu-handloom-cotton-office-wear-saree",
            "product_line": "sarees",
            "category_id": cat_map["office-wear-sarees"],
            "description": "Crisp, breathable handloom cotton saree with subtle minimalist border. Designed for all-day comfort in boardrooms and daily wear.",
            "price": 1699.0,
            "original_price": 2199.0,
            "stock": 20,
            "fabric_or_material": "100% Combed Handloom Cotton",
            "care_instructions": "Gentle cold hand wash separately with mild detergent.",
            "badge_text": "Workwear",
            "is_featured": True,
            "is_bestseller": True,
            "images": [
                "/static/sarees/office_1.jpg",
                "/static/sarees/office_2.jpg",
            ],
        },
        {
            "name": "Chanderi Soft Silk-Cotton Corporate Saree",
            "slug": "chanderi-soft-silk-cotton-corporate-saree",
            "product_line": "sarees",
            "category_id": cat_map["office-wear-sarees"],
            "description": "Feather-light Chanderi weave with delicate zari selvedge—effortless to pleat, breathable, and polished for formal meetings.",
            "price": 2499.0,
            "original_price": 3199.0,
            "stock": 15,
            "fabric_or_material": "Chanderi Silk-Cotton Blend",
            "care_instructions": "Dry clean recommended for first wash, gentle hand wash thereafter.",
            "badge_text": "Featherlight",
            "is_featured": False,
            "is_bestseller": True,
            "images": [
                "/static/sarees/office_2.jpg",
                "/static/sarees/office_1.jpg",
            ],
        },
        {
            "name": "Yeola All-Over Peacock Paithani Silk Saree",
            "slug": "yeola-all-over-peacock-paithani-silk-saree",
            "product_line": "sarees",
            "category_id": cat_map["paithani-patola"],
            "description": "Authentic Paithani artistry featuring kaleidoscope silk tones and handwoven peacock-and-lotus motifs on the pallu.",
            "price": 11999.0,
            "original_price": 14999.0,
            "stock": 4,
            "fabric_or_material": "Pure Mulberry Silk with Meenakari Zari",
            "care_instructions": "Dry clean only.",
            "badge_text": "Artisan",
            "is_featured": True,
            "is_bestseller": False,
            "images": [
                "/static/sarees/paithani_1.jpg",
                "/static/sarees/patola_1.jpg",
            ],
        },
        {
            "name": "Patan Double-Ikat Patola Heritage Saree",
            "slug": "patan-double-ikat-patola-heritage-saree",
            "product_line": "sarees",
            "category_id": cat_map["paithani-patola"],
            "description": "Vibrant geometric double-ikat Patola weave where warp and weft threads are resist-dyed before weaving for heirloom precision.",
            "price": 9499.0,
            "original_price": 11999.0,
            "stock": 5,
            "fabric_or_material": "Pure Patan Silk Ikat",
            "care_instructions": "Dry clean only.",
            "badge_text": "Double Ikat",
            "is_featured": False,
            "is_bestseller": False,
            "images": [
                "/static/sarees/patola_1.jpg",
                "/static/sarees/paithani_1.jpg",
            ],
        },
        {
            "name": "Mysore Crepe Silk Gold-Border Saree",
            "slug": "mysore-crepe-silk-gold-border-saree",
            "product_line": "sarees",
            "category_id": cat_map["mysore-organza-sarees"],
            "description": "Fluid, buttery-soft Mysore silk drape framed by a clean kasavu-inspired gold border. Ideal for festive evenings and gifting.",
            "price": 5499.0,
            "original_price": 6999.0,
            "stock": 10,
            "fabric_or_material": "Pure Mysore Crepe Silk",
            "care_instructions": "Dry clean only.",
            "badge_text": "Classic",
            "is_featured": False,
            "is_bestseller": True,
            "images": [
                "/static/sarees/mysore_1.jpg",
                "/static/sarees/organza_1.jpg",
            ],
        },
        {
            "name": "Assam Muga & Organza Festive Saree",
            "slug": "assam-muga-organza-festive-saree",
            "product_line": "sarees",
            "category_id": cat_map["mysore-organza-sarees"],
            "description": "Golden-hued traditional weave with delicate floral motifs and airy organza grace for daytime celebrations.",
            "price": 4799.0,
            "original_price": 5999.0,
            "stock": 9,
            "fabric_or_material": "Silk Organza & Muga Blend",
            "care_instructions": "Dry clean only.",
            "badge_text": "Festive",
            "is_featured": False,
            "is_bestseller": False,
            "images": [
                "/static/sarees/organza_1.jpg",
                "/static/sarees/mysore_1.jpg",
            ],
        },
    ]

    for p in products_data:
        imgs = p.pop("images", [])
        prod = Product(**p, is_active=True)
        db.add(prod)
        db.flush()
        for idx, url in enumerate(imgs):
            db.add(
                ProductImage(
                    product_id=prod.id,
                    url=url,
                    sort_order=idx,
                    is_primary=(idx == 0),
                )
            )

    db.commit()
