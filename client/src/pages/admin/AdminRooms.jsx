import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import Modal from '../../components/Modal.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { CATEGORY_LABELS, formatCurrency } from '../../utils/format.js';

const EMPTY_FORM = {
  roomNumber: '',
  name: '',
  category: 'DELUXE',
  tagline: '',
  description: '',
  pricePerNight: 350,
  capacity: 2,
  sizeSqFt: 500,
  bedType: '1 King Bed',
  viewType: 'Garden View',
  floor: 1,
  amenitiesText: 'Smart Digital Lock, High-Speed Wi-Fi, Rain Shower, Artisan Minibar',
  imagesText:
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1400&q=85',
  panoramaUrl: '',
  status: 'AVAILABLE',
  isFeatured: false,
};

export default function AdminRooms() {
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadRooms = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/rooms');
      setRooms(data.rooms);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (room) => {
    setEditingId(room.id);
    setForm({
      roomNumber: room.roomNumber,
      name: room.name,
      category: room.category,
      tagline: room.tagline || '',
      description: room.description,
      pricePerNight: room.pricePerNight,
      capacity: room.capacity,
      sizeSqFt: room.sizeSqFt,
      bedType: room.bedType,
      viewType: room.viewType,
      floor: room.floor,
      amenitiesText: (room.amenities || []).join(', '),
      imagesText: (room.images || []).join('\n'),
      panoramaUrl: room.panoramaUrl || '',
      status: room.status,
      isFeatured: Boolean(room.isFeatured),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      roomNumber: form.roomNumber.trim(),
      name: form.name.trim(),
      category: form.category,
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      pricePerNight: Number(form.pricePerNight),
      capacity: Number(form.capacity),
      sizeSqFt: Number(form.sizeSqFt),
      bedType: form.bedType.trim(),
      viewType: form.viewType.trim(),
      floor: Number(form.floor),
      amenities: form.amenitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      images: form.imagesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      panoramaUrl: form.panoramaUrl.trim(),
      status: form.status,
      isFeatured: Boolean(form.isFeatured),
    };

    try {
      if (editingId) {
        await api.put(`/admin/rooms/${editingId}`, payload);
        toast.success('Suite updated successfully.');
      } else {
        await api.post('/admin/rooms', payload);
        toast.success('New suite added successfully.');
      }
      setModalOpen(false);
      await loadRooms();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (room) => {
    if (!window.confirm(`Delete Room ${room.roomNumber} (${room.name})? This cannot be undone.`)) {
      return;
    }
    try {
      await api.delete(`/admin/rooms/${room.id}`);
      toast.success('Room deleted.');
      await loadRooms();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Inventory Control</p>
          <h2 className="text-2xl font-light text-royal-green mt-1">Rooms &amp; Suites</h2>
        </div>
        <button type="button" onClick={openAdd} className="btn-gold py-2.5 px-5">
          <Plus className="w-4 h-4" />
          Add New Room
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading rooms..." />
      ) : (
        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-royal-cream text-[10px] uppercase tracking-[0.16em] text-royal-muted">
              <tr>
                <th className="px-5 py-3.5">Room</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Rate / Night</th>
                <th className="px-5 py-3.5">Capacity</th>
                <th className="px-5 py-3.5">Floor</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-sand/70">
              {rooms.map((r) => (
                <tr key={r.id} className="hover:bg-royal-cream/50">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={r.images?.[0]}
                        alt={r.name}
                        className="w-12 h-9 object-cover border border-royal-sand shrink-0"
                      />
                      <div>
                        <p className="font-semibold text-royal-green">
                          {r.roomNumber} · {r.name}
                        </p>
                        <p className="text-[11px] text-royal-muted">{r.viewType}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">{CATEGORY_LABELS[r.category]}</td>
                  <td className="px-5 py-3.5 font-medium">{formatCurrency(r.pricePerNight)}</td>
                  <td className="px-5 py-3.5">{r.capacity} Guests</td>
                  <td className="px-5 py-3.5">Floor {r.floor}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      className="inline-flex items-center gap-1 border border-royal-sand hover:border-royal-gold px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-royal-green"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(r)}
                      className="inline-flex items-center gap-1 border border-rose-200 hover:bg-rose-50 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-rose-700"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Room / Suite' : 'Add New Room / Suite'}
        subtitle="Room Inventory"
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-luxury">Room Number *</label>
              <input
                required
                value={form.roomNumber}
                onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-luxury">Suite Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="label-luxury">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-luxury py-2"
              >
                <option value="DELUXE">Deluxe Room</option>
                <option value="PREMIUM">Premium Room</option>
                <option value="LUXURY_SUITE">Luxury Suite</option>
              </select>
            </div>
            <div>
              <label className="label-luxury">Price / Night ($) *</label>
              <input
                required
                type="number"
                min="50"
                value={form.pricePerNight}
                onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
            <div>
              <label className="label-luxury">Capacity *</label>
              <input
                required
                type="number"
                min="1"
                max="10"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
            <div>
              <label className="label-luxury">Status *</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-luxury py-2"
              >
                <option value="AVAILABLE">Available</option>
                <option value="BOOKED">Booked</option>
                <option value="OCCUPIED">Occupied</option>
                <option value="CLEANING">Cleaning</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-luxury">Size (sq ft) *</label>
              <input
                required
                type="number"
                min="150"
                value={form.sizeSqFt}
                onChange={(e) => setForm({ ...form, sizeSqFt: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
            <div>
              <label className="label-luxury">Bed Type *</label>
              <input
                required
                value={form.bedType}
                onChange={(e) => setForm({ ...form, bedType: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
            <div>
              <label className="label-luxury">Floor *</label>
              <input
                required
                type="number"
                min="1"
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-luxury">View Type *</label>
              <input
                required
                value={form.viewType}
                onChange={(e) => setForm({ ...form, viewType: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
            <div>
              <label className="label-luxury">Tagline</label>
              <input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="input-luxury py-2"
              />
            </div>
          </div>

          <div>
            <label className="label-luxury">Description *</label>
            <textarea
              required
              minLength={15}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-luxury py-2"
            />
          </div>

          <div>
            <label className="label-luxury">Amenities (comma-separated)</label>
            <input
              value={form.amenitiesText}
              onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
              className="input-luxury py-2"
            />
          </div>

          <div>
            <label className="label-luxury">Royalty-Free Image URLs (one per line) *</label>
            <textarea
              required
              rows={2}
              value={form.imagesText}
              onChange={(e) => setForm({ ...form, imagesText: e.target.value })}
              className="input-luxury py-2 text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-royal-green">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              className="accent-royal-gold"
            />
            Feature this suite on the Home Page
          </label>

          <div className="flex justify-end gap-3 pt-3 border-t border-royal-sand">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-outline-dark py-2.5">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-gold py-2.5">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Room'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
