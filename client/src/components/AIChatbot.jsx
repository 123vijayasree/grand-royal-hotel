import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const QUICK_PROMPTS = [
  'Room rates & types',
  'Smart Digital Lock help',
  'Check-in & check-out times',
  'Room service & dining',
  'Cancellation policy',
  'Emergency assistance',
];

function getReply(raw) {
  const q = raw.toLowerCase();

  if (/(hello|hi|hey|namaste|good morning|good evening)/.test(q)) {
    return {
      text: 'Welcome to Grand Royal. I am your 24/7 digital concierge. How may I assist with your suites, Smart Digital Lock, dining, or reservations?',
    };
  }
  if (/(rate|price|cost|room|suite|deluxe|premium)/.test(q)) {
    return {
      text: 'We offer three curated categories:\n• Deluxe Rooms — from $320 / night (480–530 sq ft)\n• Premium Rooms — from $540 / night (690–760 sq ft)\n• Luxury Suites — from $1,180 / night (1,320–1,780 sq ft)\nAll stays include complimentary Wi-Fi, 24/7 concierge, and an encrypted Smart Digital Lock PIN.',
      action: { label: 'Explore Rooms', to: '/rooms' },
    };
  }
  if (/(lock|pin|door|key|code|keypad|locked out)/.test(q)) {
    return {
      text: 'Upon confirmed payment, a unique 6-digit PIN is generated, hashed with bcrypt, and emailed solely to your private inbox. It is never displayed on any screen. It activates after Receptionist/Admin check-in verification and expires at check-out. After 3 wrong attempts, the door locks out and alerts Admin.',
      action: { label: 'Open Door Simulator', to: '/door-simulator' },
    };
  }
  if (/(check-in|checkin|check in|check-out|checkout|check out|time|early|late)/.test(q)) {
    return {
      text: 'Standard check-in begins at 2:00 PM (requires ID verification to activate your Smart Digital Lock PIN). Check-out is by 12:00 PM, after which your suite PIN automatically expires.',
    };
  }
  if (/(food|dining|menu|room service|breakfast|dinner|order)/.test(q)) {
    return {
      text: 'Our 24/7 In-Room Dining offers Royal Breakfast, gourmet mains (Rack of Lamb, Truffle Risotto, Sea Bass), artisan desserts, and botanical beverages. Place orders directly from the Room Service page for active stays.',
      action: { label: 'Order Room Service', to: '/room-service' },
    };
  }
  if (/(cancel|refund|reschedule)/.test(q)) {
    return {
      text: 'Cancellation refund policy:\n• 7+ days before check-in: 100% refund\n• 3–6 days before check-in: 75% refund\n• 1–2 days before check-in: 50% refund\nCancelling immediately revokes your Smart Digital Lock PIN.',
      action: { label: 'Manage My Bookings', to: '/my-bookings' },
    };
  }
  if (/(spa|pool|gym|facility|facilities|amenities|transfer|airport)/.test(q)) {
    return {
      text: 'Estate facilities include our heated Infinity Lagoon & Cabanas, Royal Botanical Spa, Sovereign Fine Dining, 24/7 Butler Service, Private Wellness Studio, and chauffeur airport transfers.',
      action: { label: 'View Facilities', to: '/about' },
    };
  }
  if (/(invoice|pdf|receipt|bill)/.test(q)) {
    return {
      text: 'You can download a branded Grand Royal PDF invoice (itemizing room charges, taxes, and in-room dining) anytime from your My Bookings dashboard.',
      action: { label: 'Go to My Bookings', to: '/my-bookings' },
    };
  }
  if (/(emergency|sos|help|security|urgent|medical|fire)/.test(q)) {
    return {
      text: 'For immediate emergencies, please use the red Emergency SOS button inside your My Bookings dashboard, or call our 24/7 Concierge Desk at +1 (800) 555-0199.',
      action: { label: 'Contact Concierge', to: '/contact' },
    };
  }
  if (/(book|reserve|availability|search)/.test(q)) {
    return {
      text: 'Use our real-time Availability Search to filter open suites by dates, guests, and category with guaranteed double-booking protection.',
      action: { label: 'Search Availability', to: '/search' },
    };
  }
  if (/(360|tour|panorama|virtual)/.test(q)) {
    return {
      text: 'Every suite features an interactive 360° panoramic virtual tour powered by Pannellum. Open any room details page and select the "360° Virtual Tour" tab.',
      action: { label: 'Browse Suites', to: '/rooms' },
    };
  }

  return {
    text: 'I am happy to help with room rates, availability, Smart Digital Lock security, in-room dining, cancellation policy, 360° tours, or PDF invoices. Could you rephrase your question or choose a topic below?',
  };
}

export default function AIChatbot() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Greetings from Grand Royal. I am your rule-based AI Concierge. Ask me about suites, rates, Smart Lock PINs, dining, or policies.',
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = (text) => {
    const clean = text.trim();
    if (!clean) return;
    const reply = getReply(clean);
    setMessages((prev) => [...prev, { role: 'user', text: clean }, { role: 'bot', ...reply }]);
    setInput('');
  };

  return (
    <div className="fixed bottom-5 left-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 bg-royal-green text-royal-gold border border-royal-gold px-5 py-3.5 shadow-luxury hover:bg-royal-emerald transition-all group"
          aria-label="Open Grand Royal Concierge Chatbot"
        >
          <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-white hidden sm:inline">
            Concierge AI
          </span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[370px] h-[500px] bg-white border border-royal-gold/60 shadow-luxury flex flex-col overflow-hidden animate-fade-up">
          <div className="bg-royal-green text-white px-5 py-4 border-b border-royal-gold/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 border border-royal-gold/60 flex items-center justify-center bg-royal-deep">
                <Bot className="w-4 h-4 text-royal-gold" />
              </div>
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-white">
                  Royal Concierge
                </p>
                <p className="text-[10px] text-royal-gold">Instant Assistant · Always On</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-white/70 hover:text-royal-gold"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-royal-cream/60">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-royal-green text-white border border-royal-green'
                      : 'bg-white text-royal-ink border border-royal-sand'
                  }`}
                >
                  {m.text}
                  {m.action && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(m.action.to);
                      }}
                      className="block mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-royal-goldDark hover:text-royal-green underline"
                    >
                      {m.action.label} →
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="px-3 py-2 border-t border-royal-sand bg-white flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => send(qp)}
                className="shrink-0 text-[10px] border border-royal-sand hover:border-royal-gold bg-royal-cream px-2.5 py-1 text-royal-green whitespace-nowrap"
              >
                {qp}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="p-3 bg-white border-t border-royal-sand flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about rooms, PIN, dining..."
              className="flex-1 bg-royal-cream border border-royal-sand px-3 py-2 text-xs focus:outline-none focus:border-royal-gold"
            />
            <button
              type="submit"
              className="bg-royal-gold text-royal-green px-3 py-2 hover:bg-royal-goldLight transition-colors"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
