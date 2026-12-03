import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, ShoppingBag, Sparkles, X } from 'lucide-react';
import { formatINR } from '../api';

export default function ProductDetailModal({
  product,
  isLiked,
  onToggleLike,
  onAddToCart,
  onClose,
}) {
  const dialogRef = useRef(null);
  const trackRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (product) {
      setActiveSlide(0);
      setQty(1);
      if (!dlg.open) dlg.showModal();
      if (trackRef.current) trackRef.current.scrollLeft = 0;
    } else if (dlg.open) {
      dlg.close();
    }
  }, [product]);

  if (!product) {
    return <dialog ref={dialogRef} aria-label="Product details" />;
  }

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [{ id: 0, url: '/logo.png' }];

  const discount =
    product.original_price && product.original_price > product.price
      ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
      : 0;

  const goToSlide = (index) => {
    const track = trackRef.current;
    if (!track) return;
    const wrapped = (index + images.length) % images.length;
    const width = track.clientWidth;
    track.scrollTo({ left: wrapped * width, behavior: 'smooth' });
    setActiveSlide(wrapped);
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    if (idx !== activeSlide && idx >= 0 && idx < images.length) {
      setActiveSlide(idx);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="product-modal-title"
      onClose={onClose}
    >
      <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '92dvh' }}>
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 14px',
            borderBottom: '1px solid var(--gold-border)',
            background: 'var(--ivory-light)',
          }}
        >
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--gold-dark)',
            }}
          >
            {product.category_name || (product.product_line === 'sarees' ? 'Saree' : 'Hair Clip')}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="icon-btn"
              aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
              onClick={() => onToggleLike(product.id)}
              style={{ width: 34, height: 34, color: isLiked ? '#C43A3A' : 'var(--green)' }}
            >
              <Heart size={16} fill={isLiked ? '#C43A3A' : 'none'} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close product details"
              onClick={onClose}
              style={{ width: 34, height: 34 }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {/* Carousel */}
          <section
            className="carousel"
            aria-roledescription="carousel"
            aria-label={`${product.name} photos`}
          >
            {images.length > 1 && (
              <div className="carousel-controls">
                <button
                  type="button"
                  className="carousel-nav-btn"
                  aria-label="Previous image"
                  onClick={() => goToSlide(activeSlide - 1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="carousel-nav-btn"
                  aria-label="Next image"
                  onClick={() => goToSlide(activeSlide + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}

            <div
              ref={trackRef}
              className="carousel-track"
              tabIndex={0}
              role="group"
              aria-label="Product images"
              onScroll={handleTrackScroll}
            >
              {images.map((img, i) => (
                <div
                  key={img.id || i}
                  className="carousel-slide"
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${images.length}`}
                >
                  <img src={img.url} alt={`${product.name} view ${i + 1}`} />
                </div>
              ))}
            </div>

            {images.length > 1 && (
              <nav className="carousel-markers" aria-label="Choose a photo">
                {images.map((img, i) => (
                  <button
                    key={img.id || i}
                    type="button"
                    className="carousel-marker-btn"
                    aria-label={`View photo ${i + 1}`}
                    aria-current={activeSlide === i ? 'true' : undefined}
                    onClick={() => goToSlide(i)}
                  />
                ))}
              </nav>
            )}
          </section>

          {/* Details */}
          <div style={{ padding: '14px 16px 20px' }}>
            <h1
              id="product-modal-title"
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.5rem',
                lineHeight: 1.15,
                color: 'var(--green)',
                margin: '0 0 8px',
              }}
            >
              {product.name}
            </h1>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 12 }}>
              <span style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--green)' }}>
                {formatINR(product.price)}
              </span>
              {product.original_price > product.price && (
                <>
                  <span
                    style={{
                      fontSize: '0.95rem',
                      color: 'var(--text-muted)',
                      textDecoration: 'line-through',
                    }}
                  >
                    {formatINR(product.original_price)}
                  </span>
                  <span className="discount-tag">{discount}% OFF</span>
                </>
              )}
            </div>

            <p style={{ fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-dark)', margin: '0 0 14px' }}>
              {product.description}
            </p>

            <div
              style={{
                display: 'grid',
                gap: 8,
                background: 'var(--ivory)',
                border: '1px solid var(--gold-border)',
                borderRadius: 12,
                padding: 12,
                fontSize: '0.82rem',
              }}
            >
              {product.fabric_or_material && (
                <div>
                  <strong style={{ color: 'var(--green)' }}>Craft & Material: </strong>
                  <span>{product.fabric_or_material}</span>
                </div>
              )}
              {product.care_instructions && (
                <div>
                  <strong style={{ color: 'var(--green)' }}>Care: </strong>
                  <span>{product.care_instructions}</span>
                </div>
              )}
              <div>
                <strong style={{ color: 'var(--green)' }}>Availability: </strong>
                <span style={{ color: product.stock > 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                  {product.stock > 0 ? `In Stock (${product.stock} available)` : 'Out of Stock'}
                </span>
              </div>
              {product.product_line === 'hair_clips' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gold-dark)', fontWeight: 600 }}>
                  <Sparkles size={14} /> Handcrafted at home in small batches
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Footer Action */}
        <div
          style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--gold-border)',
            background: 'var(--ivory-light)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              border: '1.5px solid var(--gold-border)',
              borderRadius: 10,
              background: '#fff',
            }}
          >
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              style={{ border: 'none', background: 'none', padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}
            >
              −
            </button>
            <span style={{ minWidth: 24, textAlign: 'center', fontWeight: 700, fontSize: '0.9rem' }}>
              {qty}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
              style={{ border: 'none', background: 'none', padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}
            >
              +
            </button>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ flex: 1, padding: '12px 16px' }}
            disabled={product.stock <= 0}
            onClick={() => {
              onAddToCart(product, qty);
              onClose();
            }}
          >
            <ShoppingBag size={17} />
            {product.stock > 0 ? `Add to Bag • ${formatINR(product.price * qty)}` : 'Sold Out'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
