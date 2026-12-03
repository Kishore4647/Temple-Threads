import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { api, formatINR } from '../api';

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderSuccess,
}) {
  const dialogRef = useRef(null);
  const [step, setStep] = useState('bag'); // 'bag' | 'checkout' | 'success'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    shipping_address: '',
    city: '',
    pincode: '',
    payment_method: 'COD',
    notes: '',
  });

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (isOpen) {
      setError('');
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
      setTimeout(() => {
        setStep('bag');
        setPlacedOrder(null);
      }, 200);
    }
  }, [isOpen]);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const freeThreshold = settings?.free_shipping_threshold ?? 999;
  const baseShipping = settings?.shipping_fee ?? 79;
  const shippingFee = subtotal === 0 || subtotal >= freeThreshold ? 0 : baseShipping;
  const total = subtotal + shippingFee;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        ...form,
        items: cart.map((i) => ({ product_id: i.id, quantity: i.quantity })),
      });
      setPlacedOrder(order);
      setStep('success');
      onClearCart();
      onOrderSuccess?.();
    } catch (err) {
      setError(err.message || 'Could not place order. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="drawer-dialog"
      closedby="any"
      aria-labelledby="cart-drawer-title"
      onClose={onClose}
    >
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header */}
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--gold-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--ivory)',
          }}
        >
          <h1
            id="cart-drawer-title"
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '1.35rem',
              margin: 0,
              color: 'var(--green)',
            }}
          >
            {step === 'bag' && `Your Bag (${cart.reduce((s, i) => s + i.quantity, 0)})`}
            {step === 'checkout' && 'Delivery & Payment'}
            {step === 'success' && 'Order Confirmed'}
          </h1>
          <button type="button" className="icon-btn" aria-label="Close bag" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {step === 'bag' && (
            <>
              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-muted)' }}>
                  <ShoppingBag size={42} style={{ margin: '0 auto 12px', color: 'var(--gold)' }} />
                  <p style={{ fontWeight: 600, color: 'var(--green)', margin: '0 0 6px' }}>
                    Your Temple Threads bag is empty
                  </p>
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>
                    Explore handcrafted flower hair clips and heritage sarees to add items.
                  </p>
                </div>
              ) : (
                <>
                  {/* Free shipping progress */}
                  <div
                    style={{
                      background: 'var(--green-soft)',
                      border: '1px solid rgba(13, 59, 38, 0.15)',
                      borderRadius: 12,
                      padding: '10px 12px',
                      marginBottom: 14,
                      fontSize: '0.8rem',
                      color: 'var(--green)',
                      fontWeight: 600,
                    }}
                  >
                    {remainingForFree === 0
                      ? 'You unlocked FREE shipping!'
                      : `Add ${formatINR(remainingForFree)} more for FREE shipping`}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          gap: 12,
                          padding: 10,
                          borderRadius: 12,
                          border: '1px solid var(--gold-border)',
                          background: '#fff',
                        }}
                      >
                        <img
                          src={item.image || '/logo.png'}
                          alt={item.name}
                          style={{ width: 68, height: 76, objectFit: 'cover', borderRadius: 8 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontFamily: 'var(--font-serif)',
                              fontWeight: 700,
                              fontSize: '1rem',
                              color: 'var(--green)',
                              marginBottom: 4,
                            }}
                          >
                            {item.name}
                          </div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>
                            {formatINR(item.price)}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                border: '1px solid var(--gold-border)',
                                borderRadius: 8,
                              }}
                            >
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                                style={{ border: 'none', background: 'none', padding: '4px 8px', cursor: 'pointer' }}
                              >
                                <Minus size={14} />
                              </button>
                              <span style={{ padding: '0 8px', fontSize: '0.84rem', fontWeight: 700 }}>
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                                style={{ border: 'none', background: 'none', padding: '4px 8px', cursor: 'pointer' }}
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => onRemoveItem(item.id)}
                              style={{
                                border: 'none',
                                background: 'none',
                                color: 'var(--danger)',
                                cursor: 'pointer',
                                padding: 4,
                              }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handlePlaceOrder} style={{ display: 'grid', gap: 12 }}>
              {error && (
                <div
                  style={{
                    background: '#FDECEC',
                    color: 'var(--danger)',
                    padding: 10,
                    borderRadius: 10,
                    fontSize: '0.84rem',
                    fontWeight: 600,
                  }}
                >
                  {error}
                </div>
              )}

              <div>
                <label className="field-label" htmlFor="co-name">Full Name *</label>
                <input
                  id="co-name"
                  className="field-input"
                  required
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  placeholder="e.g. Ananya Krishnan"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="co-phone">Mobile / WhatsApp Number *</label>
                <input
                  id="co-phone"
                  className="field-input"
                  required
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="co-email">Email (optional)</label>
                <input
                  id="co-email"
                  type="email"
                  className="field-input"
                  value={form.customer_email}
                  onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="co-addr">Delivery Address *</label>
                <textarea
                  id="co-addr"
                  className="field-input"
                  rows={2}
                  required
                  value={form.shipping_address}
                  onChange={(e) => setForm({ ...form, shipping_address: e.target.value })}
                  placeholder="House/Flat No, Street, Landmark"
                />
              </div>
              <div className="form-grid two-col">
                <div>
                  <label className="field-label" htmlFor="co-city">City *</label>
                  <input
                    id="co-city"
                    className="field-input"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Chennai"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="co-pin">Pincode *</label>
                  <input
                    id="co-pin"
                    className="field-input"
                    required
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    placeholder="600001"
                  />
                </div>
              </div>
              <div>
                <label className="field-label" htmlFor="co-pay">Payment Method</label>
                <select
                  id="co-pay"
                  className="field-input"
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                >
                  <option value="COD">Cash on Delivery (COD)</option>
                  <option value="UPI">UPI / GPay / PhonePe</option>
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="co-notes">Gift / Styling Note (optional)</label>
                <input
                  id="co-notes"
                  className="field-input"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Any special packaging request"
                />
              </div>
            </form>
          )}

          {step === 'success' && placedOrder && (
            <div style={{ textAlign: 'center', padding: '24px 8px' }}>
              <CheckCircle2 size={52} style={{ color: 'var(--success)', margin: '0 auto 12px' }} />
              <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--green)', margin: '0 0 6px' }}>
                Thank you, {placedOrder.customer_name}!
              </h2>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: '0 0 16px' }}>
                Your order <strong>{placedOrder.order_number}</strong> has been received.
              </p>
              <div
                style={{
                  background: '#fff',
                  border: '1px solid var(--gold-border)',
                  borderRadius: 12,
                  padding: 14,
                  textAlign: 'left',
                  fontSize: '0.85rem',
                }}
              >
                <div><strong>Status:</strong> {placedOrder.status}</div>
                <div><strong>Payment:</strong> {placedOrder.payment_method}</div>
                <div><strong>Total Paid/Due:</strong> {formatINR(placedOrder.total)}</div>
                <div><strong>Deliver to:</strong> {placedOrder.shipping_address}, {placedOrder.city} - {placedOrder.pincode}</div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step !== 'success' && cart.length > 0 && (
          <div
            style={{
              padding: '14px 16px',
              borderTop: '1px solid var(--gold-border)',
              background: 'var(--ivory)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 8 }}>
              <span>Shipping</span>
              <span>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 700,
                fontSize: '1.05rem',
                color: 'var(--green)',
                marginBottom: 12,
              }}
            >
              <span>Total</span>
              <span>{formatINR(total)}</span>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%', padding: 12 }}
                onClick={() => setStep('checkout')}
              >
                Proceed to Checkout
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setStep('bag')}
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  className="btn-primary"
                  style={{ flex: 1, padding: 12 }}
                  disabled={submitting}
                >
                  {submitting ? 'Placing Order...' : `Confirm Order • ${formatINR(total)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
