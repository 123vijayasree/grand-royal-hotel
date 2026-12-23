import React, { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import SectionHeading from '../../components/SectionHeading.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', form);
      toast.success(data.message);
      setSent(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-20 bg-royal-cream min-h-screen">
      <section className="bg-royal-green text-white py-20 border-b border-royal-gold/30">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 text-center">
          <SectionHeading
            light
            eyebrow="24/7 Concierge"
            title="Contact Grand Royal"
            subtitle="From bespoke airport transfers to private celebration itineraries, our concierge team is always at your service."
          />
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <div className="card-luxury p-8 space-y-6">
            <h3 className="text-lg font-medium text-royal-green">Estate Directory</h3>
            <div className="gold-divider" />
            <div className="flex items-start gap-4 text-sm">
              <MapPin className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-royal-green">Address</p>
                <p className="text-xs text-royal-muted mt-1 leading-relaxed">
                  1 Royal Sovereign Boulevard, Botanical Coastline Estate, CA 93108
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 text-sm">
              <Phone className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-royal-green">Reservations &amp; Desk</p>
                <p className="text-xs text-royal-muted mt-1">+1 (800) 555-0199</p>
              </div>
            </div>
            <div className="flex items-start gap-4 text-sm">
              <Mail className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-royal-green">Email</p>
                <p className="text-xs text-royal-muted mt-1">concierge@grandroyal.com</p>
              </div>
            </div>
            <div className="flex items-start gap-4 text-sm">
              <Clock className="w-5 h-5 text-royal-gold shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-royal-green">Check-In &amp; Check-Out</p>
                <p className="text-xs text-royal-muted mt-1">
                  Check-In: 2:00 PM · Check-Out: 12:00 PM
                </p>
              </div>
            </div>
          </div>

          <div className="bg-royal-green text-white p-8 border border-royal-gold/40">
            <p className="eyebrow mb-2">Private Events</p>
            <h4 className="text-lg font-light mb-2">Weddings, Retreats &amp; Buyouts</h4>
            <p className="text-xs text-white/75 leading-relaxed">
              Our events curator arranges full-estate buyouts, candlelit conservatory dinners, and
              executive retreats for up to 120 guests.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="card-luxury p-8 sm:p-10">
            <p className="eyebrow mb-2">Send a Message</p>
            <h3 className="text-2xl font-light text-royal-green mb-6">
              Direct Concierge Inquiry
            </h3>
            {sent && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                Your message has been received and logged with our concierge team. We will respond
                shortly.
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="label-luxury">Full Name *</label>
                  <input
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="label-luxury">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="input-luxury"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="label-luxury">Phone (Optional)</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1 ..."
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="label-luxury">Subject *</label>
                  <input
                    required
                    minLength={3}
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Suite inquiry, dining, transfer..."
                    className="input-luxury"
                  />
                </div>
              </div>
              <div>
                <label className="label-luxury">Message *</label>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="How may our concierge assist you?"
                  className="input-luxury"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-gold">
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
