import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Utensils } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import SectionHeading from '../../components/SectionHeading.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { formatCurrency, formatDateTime } from '../../utils/format.js';

const CATS = ['ALL', 'BREAKFAST', 'MAIN_COURSE', 'DESSERT', 'BEVERAGE'];

export default function RoomServicePage() {
  const { user } = useAuth();
  const toast = useToast();

  const [menu, setMenu] = useState([]);
  const [category, setCategory] = useState('ALL');
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [bookingId, setBookingId] = useState('');
  const [notes, setNotes] = useState('');
  const [cart, setCart] = useState({});
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const mRes = await api.get('/dining/menu');
      setMenu(mRes.data.items || []);

      if (user) {
        const [bRes, oRes] = await Promise.all([
          api.get('/bookings/my'),
          api.get('/dining/orders/my'),
        ]);
        const eligible = (bRes.data.bookings || []).filter((b) =>
          ['CHECKED_IN', 'CONFIRMED'].includes(b.status)
        );
        setBookings(eligible);
        if (eligible[0] && !bookingId) setBookingId(String(eligible[0].id));
        setOrders(oRes.data.orders || []);
      }
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const updateQty = (item, delta) => {
    setCart((prev) => {
      const nextQty = (prev[item.id]?.qty || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      }
      return { ...prev, [item.id]: { item, qty: nextQty } };
    });
  };

  const cartEntries = Object.values(cart);
  const cartTotal = cartEntries.reduce((s, e) => s + e.item.price * e.qty, 0);

  const filteredMenu =
    category === 'ALL' ? menu : menu.filter((i) => i.category === category);

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to place an in-room dining order.');
      return;
    }
    if (!bookingId) {
      toast.error('No active or confirmed reservation selected.');
      return;
    }
    if (cartEntries.length === 0) {
      toast.error('Please add at least one dish to your order.');
      return;
    }

    setPlacing(true);
    try {
      const { data } = await api.post('/dining/orders', {
        bookingId: Number(bookingId),
        notes,
        items: cartEntries.map((e) => ({ menuItemId: e.item.id, quantity: e.qty })),
      });
      toast.success(data.message);
      setCart({});
      setNotes('');
      await loadData();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="pt-20 min-h-screen bg-royal-cream pb-20">
      <section className="bg-royal-green text-white py-16 border-b border-royal-gold/30">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 text-center">
          <SectionHeading
            light
            eyebrow="24/7 In-Room Dining"
            title="Culinary Service to Your Suite"
            subtitle="Seasonal creations crafted by our executive chefs and delivered privately to your door."
          />
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
        <div className="flex flex-wrap gap-2 mb-8">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-4 py-2 text-[10px] font-medium uppercase tracking-[0.16em] border ${
                category === c
                  ? 'bg-royal-green text-royal-gold border-royal-green'
                  : 'bg-white text-royal-green border-royal-sand hover:border-royal-gold'
              }`}
            >
              {c.replace('_', ' ')}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner label="Preparing menu..." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Menu Grid */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {filteredMenu.map((item) => {
                const qty = cart[item.id]?.qty || 0;
                return (
                  <article key={item.id} className="card-luxury overflow-hidden flex flex-col">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-44 object-cover"
                        loading="lazy"
                      />
                    )}
                    <div className="p-5 flex flex-col flex-1">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-royal-green">{item.name}</h3>
                        <span className="text-sm font-semibold text-royal-goldDark shrink-0">
                          {formatCurrency(item.price)}
                        </span>
                      </div>
                      <p className="text-[10px] uppercase tracking-wider text-emerald-700 mb-2">
                        {item.category.replace('_', ' ')} · {item.isVeg ? 'Vegetarian' : 'Signature'}
                      </p>
                      <p className="text-xs text-royal-muted leading-relaxed flex-1 mb-4">
                        {item.description}
                      </p>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => updateQty(item, 1)}
                          className="btn-outline-dark py-2 text-[10px] w-full"
                        >
                          <Plus className="w-3 h-3" /> Add to Tray
                        </button>
                      ) : (
                        <div className="flex items-center justify-between border border-royal-gold bg-royal-cream px-2 py-1.5">
                          <button
                            type="button"
                            onClick={() => updateQty(item, -1)}
                            className="p-1 text-royal-green hover:text-royal-goldDark"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-xs font-semibold text-royal-green">{qty}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(item, 1)}
                            className="p-1 text-royal-green hover:text-royal-goldDark"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Tray / Checkout Sidebar */}
            <div className="lg:col-span-4 space-y-6 sticky top-24">
              <form onSubmit={placeOrder} className="card-luxury p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-royal-sand pb-3">
                  <ShoppingBag className="w-4 h-4 text-royal-gold" />
                  <h3 className="text-sm font-medium text-royal-green uppercase tracking-wider">
                    Your Dining Tray
                  </h3>
                </div>

                {!user ? (
                  <div className="text-xs text-royal-muted space-y-3">
                    <p>Sign in with your guest account to charge orders to your suite.</p>
                    <Link to="/login" className="btn-gold w-full py-2.5">
                      Sign In to Order
                    </Link>
                  </div>
                ) : bookings.length === 0 ? (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3">
                    You need an active checked-in or confirmed stay to place room service orders.
                  </p>
                ) : (
                  <>
                    <div>
                      <label className="label-luxury">Deliver to Suite</label>
                      <select
                        value={bookingId}
                        onChange={(e) => setBookingId(e.target.value)}
                        className="input-luxury py-2 text-xs"
                      >
                        {bookings.map((b) => (
                          <option key={b.id} value={b.id}>
                            Room {b.room?.roomNumber} — {b.bookingCode} ({b.status})
                          </option>
                        ))}
                      </select>
                    </div>

                    {cartEntries.length === 0 ? (
                      <p className="text-xs text-royal-muted py-4 text-center">
                        Your tray is currently empty.
                      </p>
                    ) : (
                      <div className="space-y-2 border-y border-royal-sand py-3 text-xs">
                        {cartEntries.map(({ item, qty }) => (
                          <div key={item.id} className="flex justify-between gap-2">
                            <span>
                              {qty}× {item.name}
                            </span>
                            <span className="font-medium">{formatCurrency(item.price * qty)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Dietary notes or preferred delivery time..."
                      className="input-luxury py-2 text-xs"
                    />

                    <div className="flex justify-between font-semibold text-royal-green text-sm">
                      <span>Tray Total</span>
                      <span>{formatCurrency(cartTotal)}</span>
                    </div>

                    <button
                      type="submit"
                      disabled={placing || cartEntries.length === 0}
                      className="btn-gold w-full py-3"
                    >
                      <Utensils className="w-3.5 h-3.5" />
                      {placing ? 'Sending to Kitchen...' : 'Place Room Service Order'}
                    </button>
                  </>
                )}
              </form>

              {orders.length > 0 && (
                <div className="card-luxury p-6 space-y-3">
                  <h4 className="eyebrow">Your Recent Orders</h4>
                  <div className="space-y-3">
                    {orders.slice(0, 4).map((o) => (
                      <div key={o.id} className="border-b border-royal-sand pb-3 last:border-0 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-royal-green">{o.orderCode}</span>
                          <StatusBadge status={o.status} />
                        </div>
                        <p className="text-royal-muted">
                          {formatCurrency(o.totalAmount)} · {formatDateTime(o.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
