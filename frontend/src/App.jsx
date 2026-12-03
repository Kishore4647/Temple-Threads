import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Flower2,
  Heart,
  Home,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { api, formatINR } from './api';
import SplashIntro from './components/SplashIntro';
import ProductDetailModal from './components/ProductDetailModal';
import CartDrawer from './components/CartDrawer';
import AdminPanel from './components/AdminPanel';

export default function App() {
  const [showSplash, setShowSplash] = useState(
    () => window.location.pathname !== '/admin'
  );
  const [view, setView] = useState(
    () => (window.location.pathname === '/admin' ? 'admin' : 'home')
  ); // 'home' | 'sarees' | 'hair_clips' | 'admin'
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [wishlistOnly, setWishlistOnly] = useState(false);

  const [settings, setSettings] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState('');

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tt_cart') || '[]');
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tt_wishlist') || '[]');
    } catch {
      return [];
    }
  });

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    localStorage.setItem('tt_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('tt_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const loadStoreData = useCallback(async () => {
    setLoading(true);
    try {
      const [sets, cats, prods] = await Promise.all([
        api.getSettings(),
        api.getCategories({ active_only: true }),
        api.getProducts({ active_only: true }),
      ]);
      setSettings(sets);
      setCategories(cats);
      setProducts(prods);
    } catch (err) {
      showToast(err.message || 'Unable to connect to store server');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  useEffect(() => {
    const onPopState = () => {
      setView(window.location.pathname === '/admin' ? 'admin' : 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (nextView, catId = null) => {
    if (nextView !== 'admin' && window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    }
    setView(nextView);
    setSelectedCategoryId(catId);
    setWishlistOnly(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleWishlist = (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const addToCart = (product, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock || 99, existing.quantity + qty);
        return prev.map((i) => (i.id === product.id ? { ...i, quantity: nextQty } : i));
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.images?.[0]?.url || '/logo.png',
          quantity: qty,
        },
      ];
    });
    showToast(`Added "${product.name}" to bag`);
  };

  const updateCartQty = (id, qty) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.id !== id));
    } else {
      setCart((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)));
    }
  };

  const visibleCategories = useMemo(() => {
    if (view === 'sarees') return categories.filter((c) => c.product_line === 'sarees');
    if (view === 'hair_clips') return categories.filter((c) => c.product_line === 'hair_clips');
    return categories;
  }, [categories, view]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (view === 'sarees') list = list.filter((p) => p.product_line === 'sarees');
    if (view === 'hair_clips') list = list.filter((p) => p.product_line === 'hair_clips');
    if (selectedCategoryId) list = list.filter((p) => p.category_id === selectedCategoryId);
    if (wishlistOnly) list = list.filter((p) => wishlist.includes(p.id));
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.category_name || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.fabric_or_material || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'newest') list.sort((a, b) => b.id - a.id);
    else list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));

    return list;
  }, [products, view, selectedCategoryId, wishlistOnly, wishlist, searchQuery, sortBy]);

  const totalBagCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <>
      {showSplash && (
        <SplashIntro
          storeName={settings?.store_name || 'Temple Threads'}
          tagline={settings?.tagline}
          onFinish={() => setShowSplash(false)}
        />
      )}

      <div className="app-shell">
        {/* Announcement */}
        <div className="announcement-bar">
          {settings?.announcement_text ||
            'Free shipping on orders above ₹999 • Handcrafted with love in India'}
        </div>

        {/* Sticky Header */}
        <header className="top-header">
          <div className="top-header-inner">
            <button
              type="button"
              className="brand-btn"
              onClick={() => navigateTo('home')}
            >
              <img src="/logo.png" alt="Temple Threads" className="brand-logo" />
              <div className="brand-text-wrap">
                <span className="brand-name">{settings?.store_name || 'Temple Threads'}</span>
                <span className="brand-sub">Sarees &amp; Hair Florals</span>
              </div>
            </button>

            <nav className="desktop-nav" aria-label="Primary navigation">
              <button
                type="button"
                className={`nav-pill ${view === 'home' ? 'active' : ''}`}
                onClick={() => navigateTo('home')}
              >
                Home
              </button>
              <button
                type="button"
                className={`nav-pill ${view === 'hair_clips' ? 'active' : ''}`}
                onClick={() => navigateTo('hair_clips')}
              >
                Flower Hair Clips
              </button>
              <button
                type="button"
                className={`nav-pill ${view === 'sarees' ? 'active' : ''}`}
                onClick={() => navigateTo('sarees')}
              >
                Sarees
              </button>
            </nav>

            <div className="header-actions">
              <button
                type="button"
                className="icon-btn"
                aria-label="Toggle search"
                onClick={() => setSearchOpen((s) => !s)}
              >
                {searchOpen ? <X size={18} /> : <Search size={18} />}
              </button>

              <button
                type="button"
                className="icon-btn"
                aria-label="Wishlist"
                onClick={() => {
                  if (view === 'admin') setView('home');
                  setWishlistOnly((w) => !w);
                }}
                style={wishlistOnly ? { borderColor: '#C43A3A', color: '#C43A3A' } : undefined}
              >
                <Heart size={18} fill={wishlistOnly ? '#C43A3A' : 'none'} />
                {wishlist.length > 0 && <span className="badge-count">{wishlist.length}</span>}
              </button>

              <button
                type="button"
                className="icon-btn"
                aria-label="Open shopping bag"
                onClick={() => setCartOpen(true)}
              >
                <ShoppingBag size={18} />
                {totalBagCount > 0 && <span className="badge-count">{totalBagCount}</span>}
              </button>
            </div>
          </div>

          {searchOpen && (
            <div className="search-bar-wrap">
              <div className="search-input-box">
                <Search size={16} color="var(--gold-dark)" />
                <input
                  type="search"
                  autoFocus
                  placeholder="Search Kanjivaram, Maharaja silk, Office wear, Mogra clip..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        {/* Main View */}
        <main className="main-content">
          {view === 'admin' ? (
            <AdminPanel onDataChanged={loadStoreData} showToast={showToast} />
          ) : (
            <>
              {/* Hero & Dual Collections on Home */}
              {view === 'home' && !searchQuery && !wishlistOnly && (
                <div className="home-hero-grid">
                  <section className="hero-card" aria-label="Featured collections">
                    <div className="hero-logo-blend-wrap">
                      <img
                        src="/logo.png"
                        alt="Temple Threads"
                        className="hero-bg-logo"
                      />
                      <svg
                        className="hero-threads-svg"
                        viewBox="0 0 800 420"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <path
                          className="thread-line thread-gold-1"
                          d="M-40,210 C140,120 260,290 430,190 C590,95 690,250 840,150"
                        />
                        <path
                          className="thread-line thread-gold-2"
                          d="M-40,255 C160,165 300,320 470,225 C620,135 710,275 840,185"
                        />
                        <path
                          className="thread-line thread-green-1"
                          d="M-40,175 C120,255 280,105 460,205 C620,290 720,130 840,215"
                        />
                      </svg>
                    </div>

                    <div className="hero-text-col">
                      <p className="hero-desc">
                        Handcrafted hair florals &amp; timeless silk sarees.
                      </p>
                      <div className="hero-cta-row">
                        <button
                          type="button"
                          className="btn-gold"
                          onClick={() => navigateTo('hair_clips')}
                        >
                          <Flower2 size={16} /> Flower Clips
                        </button>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => navigateTo('sarees')}
                        >
                          Explore Sarees
                        </button>
                      </div>
                    </div>
                  </section>

                  <section className="collection-split" aria-label="Shop by collection">
                    <button
                      type="button"
                      className="collection-tile"
                      onClick={() => navigateTo('hair_clips')}
                    >
                      <img
                        src="/static/flowers/flower4.jpg"
                        alt="Handcrafted Hair Flower Clips"
                        className="collection-tile-img"
                      />
                      <div className="collection-tile-body">
                        <h2 className="collection-tile-title">Hair Flower Clips</h2>
                        <p className="collection-tile-sub">Handmade at home • Bridal &amp; daily</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="collection-tile"
                      onClick={() => navigateTo('sarees')}
                    >
                      <img
                        src="/static/sarees/kanjivaram_1.jpg"
                        alt="Heritage and Office Sarees"
                        className="collection-tile-img"
                      />
                      <div className="collection-tile-body">
                        <h2 className="collection-tile-title">Heritage Sarees</h2>
                        <p className="collection-tile-sub">Maharaja, Kanjivaram &amp; Office</p>
                      </div>
                    </button>
                  </section>
                </div>
              )}

              {/* Section Header + Sort */}
              <div className="section-header">
                <h2 className="section-title">
                  {wishlistOnly
                    ? 'Your Saved Wishlist'
                    : view === 'sarees'
                    ? 'Sarees Collection'
                    : view === 'hair_clips'
                    ? 'Designer & Flower Hair Clips'
                    : 'Curated For You'}
                </h2>
                <select
                  aria-label="Sort products"
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>

              {/* Scrollable Category Chips */}
              <div className="chips-track" role="tablist" aria-label="Filter by category">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategoryId === null}
                  className={`chip-btn ${selectedCategoryId === null ? 'active' : ''}`}
                  onClick={() => setSelectedCategoryId(null)}
                >
                  All ({view === 'home' ? products.length : products.filter((p) => p.product_line === view).length})
                </button>
                {visibleCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategoryId === cat.id}
                    className={`chip-btn ${selectedCategoryId === cat.id ? 'active' : ''}`}
                    onClick={() =>
                      setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id))
                    }
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Product Grid */}
              {loading ? (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  Loading Temple Threads collection...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="panel-card" style={{ textAlign: 'center', padding: 36 }}>
                  <p style={{ fontWeight: 600, color: 'var(--green)', margin: '0 0 8px' }}>
                    No matching products found
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setSelectedCategoryId(null);
                      setSearchQuery('');
                      setWishlistOnly(false);
                    }}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="product-grid">
                  {filteredProducts.map((product) => {
                    const liked = wishlist.includes(product.id);
                    const cover = product.images?.[0]?.url || '/logo.png';
                    const discount =
                      product.original_price && product.original_price > product.price
                        ? Math.round(
                            ((product.original_price - product.price) / product.original_price) * 100
                          )
                        : 0;

                    return (
                      <article key={product.id} className="product-card">
                        <div
                          className="product-thumb-wrap"
                          onClick={() => setSelectedProduct(product)}
                        >
                          <img
                            src={cover}
                            alt={product.name}
                            className="product-thumb"
                            loading="lazy"
                          />
                          {product.badge_text && (
                            <span className="product-badge">{product.badge_text}</span>
                          )}
                          <button
                            type="button"
                            className={`wishlist-btn ${liked ? 'liked' : ''}`}
                            aria-label={liked ? 'Remove from wishlist' : 'Save to wishlist'}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWishlist(product.id);
                            }}
                          >
                            <Heart size={16} fill={liked ? '#C43A3A' : 'none'} />
                          </button>
                          {product.images?.length > 1 && (
                            <span className="photo-count-pill">
                              {product.images.length} photos
                            </span>
                          )}
                        </div>

                        <div className="product-info">
                          <span className="product-cat-label">{product.category_name}</span>
                          <h3
                            className="product-name"
                            onClick={() => setSelectedProduct(product)}
                          >
                            {product.name}
                          </h3>

                          <div className="product-price-row">
                            <span className="price-now">{formatINR(product.price)}</span>
                            {product.original_price > product.price && (
                              <>
                                <span className="price-old">
                                  {formatINR(product.original_price)}
                                </span>
                                <span className="discount-tag">{discount}% OFF</span>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            className="add-bag-btn"
                            disabled={product.stock <= 0}
                            onClick={() => addToCart(product, 1)}
                          >
                            <ShoppingBag size={14} />
                            {product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Footer */}
              <footer
                style={{
                  marginTop: 32,
                  padding: '20px 12px',
                  borderTop: '1px solid var(--gold-border)',
                  textAlign: 'center',
                  fontSize: '0.8rem',
                  color: 'var(--text-muted)',
                }}
              >
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', fontWeight: 700, color: 'var(--green)' }}>
                  {settings?.store_name || 'Temple Threads'}
                </div>
                <div style={{ margin: '4px 0 0' }}>
                  WhatsApp: {settings?.whatsapp_number || '+91 98765 43210'} • {settings?.contact_email || 'care@templethreads.in'}
                </div>
              </footer>
            </>
          )}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <button
            type="button"
            className={`bottom-nav-item ${view === 'home' ? 'active' : ''}`}
            onClick={() => navigateTo('home')}
          >
            <Home size={20} />
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`bottom-nav-item ${view === 'sarees' ? 'active' : ''}`}
            onClick={() => navigateTo('sarees')}
          >
            <Sparkles size={20} />
            <span>Sarees</span>
          </button>
          <button
            type="button"
            className={`bottom-nav-item ${view === 'hair_clips' ? 'active' : ''}`}
            onClick={() => navigateTo('hair_clips')}
          >
            <Flower2 size={20} />
            <span>Hair Clips</span>
          </button>
          <button
            type="button"
            className="bottom-nav-item"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag size={20} />
            <span>Bag{totalBagCount > 0 ? ` (${totalBagCount})` : ''}</span>
          </button>
        </nav>
      </div>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        isLiked={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
        onToggleLike={toggleWishlist}
        onAddToCart={addToCart}
        onClose={() => setSelectedProduct(null)}
      />

      {/* Cart & Checkout Drawer */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        settings={settings}
        onUpdateQty={updateCartQty}
        onRemoveItem={(id) => setCart((prev) => prev.filter((i) => i.id !== id))}
        onClearCart={() => setCart([])}
        onOrderSuccess={loadStoreData}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
