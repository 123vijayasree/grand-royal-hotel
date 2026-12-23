import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function utcDate(offsetDays = 0) {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays)
  );
}

const ROOMS = [
  {
    roomNumber: '101',
    name: 'Garden Deluxe King',
    category: 'DELUXE',
    tagline: 'Sun-drenched sanctuary overlooking our manicured botanical courtyard',
    description:
      'An intimate retreat finished in warm oak, brushed brass, and heritage emerald textiles. Features a plush king bed, private Juliet balcony facing the rose gardens, Italian marble rain shower, and bespoke evening turndown service.',
    pricePerNight: 320,
    capacity: 2,
    sizeSqFt: 480,
    bedType: '1 King Bed',
    viewType: 'Botanical Garden View',
    floor: 1,
    amenities: [
      'Smart Digital Lock',
      'Private Balcony',
      'Rain Shower',
      'High-Speed Wi-Fi',
      'Artisan Minibar',
      'Nespresso Machine',
      '24/7 Butler Call',
      'Silk Robes & Slippers',
    ],
    images: [
      'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'AVAILABLE',
    isFeatured: true,
  },
  {
    roomNumber: '102',
    name: 'Courtyard Deluxe Twin',
    category: 'DELUXE',
    tagline: 'Refined dual-bed comfort framed by arches and tranquil fountains',
    description:
      'Designed for discerning companions, our Courtyard Deluxe Twin marries timeless architectural detailing with modern calm. Enjoy two bespoke queen-sized beds, acoustic privacy, marble vanity, and curated local tea service.',
    pricePerNight: 340,
    capacity: 3,
    sizeSqFt: 510,
    bedType: '2 Queen Beds',
    viewType: 'Fountain Courtyard View',
    floor: 1,
    amenities: [
      'Smart Digital Lock',
      'Courtyard Terrace',
      'Deep Soaking Tub',
      'High-Speed Wi-Fi',
      'Dedicated Work Desk',
      'Curated Tea Bar',
      'Pillow Menu',
      '24/7 In-Room Dining',
    ],
    images: [
      'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'OCCUPIED',
    isFeatured: false,
  },
  {
    roomNumber: '103',
    name: 'Heritage Deluxe Suite',
    category: 'DELUXE',
    tagline: 'Classic manor poise with bespoke timber millwork and garden light',
    description:
      'Inspired by the grand estates of Europe, the Heritage Deluxe offers vaulted ceilings, hand-woven carpets, a reading alcove, and a spa-inspired marble bath stocked with organic botanical amenities.',
    pricePerNight: 360,
    capacity: 2,
    sizeSqFt: 530,
    bedType: '1 King Bed',
    viewType: 'Heritage Lawn View',
    floor: 1,
    amenities: [
      'Smart Digital Lock',
      'Reading Alcove',
      'Rain Shower & Tub',
      'Smart Climate Control',
      'High-Speed Wi-Fi',
      'Espresso Station',
      'Evening Turndown',
    ],
    images: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'BOOKED',
    isFeatured: false,
  },
  {
    roomNumber: '104',
    name: 'Olive Grove Deluxe',
    category: 'DELUXE',
    tagline: 'Quiet corner haven overlooking ancient olive trees and sunlit stone paths',
    description:
      'A peaceful corner room bathed in golden afternoon light, offering linen draperies, custom gold-accented fixtures, a spacious dressing area, and direct walkway access to the heated garden pool.',
    pricePerNight: 350,
    capacity: 2,
    sizeSqFt: 495,
    bedType: '1 King Bed',
    viewType: 'Olive Grove View',
    floor: 1,
    amenities: [
      'Smart Digital Lock',
      'Poolside Access',
      'Walk-in Wardrobe',
      'Rain Shower',
      'Bluetooth Audio',
      'High-Speed Wi-Fi',
      'Complimentary Breakfast',
    ],
    images: [
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'AVAILABLE',
    isFeatured: false,
  },
  {
    roomNumber: '201',
    name: 'Infinity Pool Premium',
    category: 'PREMIUM',
    tagline: 'Expansive terrace overlooking the shimmering infinity pool and palms',
    description:
      'Elevated on the second level, the Infinity Pool Premium welcomes you with floor-to-ceiling sliding doors, a private lounging terrace, freestanding copper tub, and priority spa access.',
    pricePerNight: 540,
    capacity: 3,
    sizeSqFt: 690,
    bedType: '1 Super King Bed',
    viewType: 'Infinity Pool View',
    floor: 2,
    amenities: [
      'Smart Digital Lock',
      'Private Lounging Terrace',
      'Freestanding Soaking Tub',
      'Priority Spa Access',
      'Complimentary Breakfast',
      'Champagne Welcome',
      'High-Speed Wi-Fi',
      '24/7 Butler Service',
    ],
    images: [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'AVAILABLE',
    isFeatured: true,
  },
  {
    roomNumber: '202',
    name: 'Emerald Lagoon Premium',
    category: 'PREMIUM',
    tagline: 'Lush waterfront serenity with custom brass lighting and velvet seating',
    description:
      'Overlooking the tranquil emerald lagoon, this generous Premium sanctuary includes a separate lounge nook, double marble vanity, curated art collection, and evening cocktail service.',
    pricePerNight: 580,
    capacity: 3,
    sizeSqFt: 720,
    bedType: '1 King Bed + Daybed',
    viewType: 'Lagoon View',
    floor: 2,
    amenities: [
      'Smart Digital Lock',
      'Lagoon Terrace',
      'Lounge Area',
      'Double Marble Vanity',
      'Evening Cocktail Hour',
      'Complimentary Breakfast',
      'High-Speed Wi-Fi',
      'Pressing Service',
    ],
    images: [
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'OCCUPIED',
    isFeatured: false,
  },
  {
    roomNumber: '203',
    name: 'Horizon Terrace Premium',
    category: 'PREMIUM',
    tagline: 'Golden-hour panoramas paired with bespoke dining on your private deck',
    description:
      'Crafted for unforgettable sunsets, Horizon Terrace Premium combines expansive outdoor seating with understated indoor elegance, acoustic glass, aromatic steam shower, and sommelier-curated wine cabinet.',
    pricePerNight: 610,
    capacity: 4,
    sizeSqFt: 760,
    bedType: '1 King Bed + Sofa Bed',
    viewType: 'Panoramic Sunset View',
    floor: 2,
    amenities: [
      'Smart Digital Lock',
      'Sunset Deck',
      'Steam Shower',
      'Private Wine Cabinet',
      'Complimentary Airport Transfer',
      'Club Lounge Access',
      'High-Speed Wi-Fi',
    ],
    images: [
      'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'BOOKED',
    isFeatured: false,
  },
  {
    roomNumber: '204',
    name: 'Botanical Spa Premium',
    category: 'PREMIUM',
    tagline: 'Private wellness retreat with aromatic bath rituals and garden terrace',
    description:
      'An oasis tailored for restoration, featuring a private hydrotherapy soaking tub, yoga mat & meditation audio, organic herbal apothecary bar, and direct elevator access to the Royal Spa.',
    pricePerNight: 590,
    capacity: 2,
    sizeSqFt: 700,
    bedType: '1 King Bed',
    viewType: 'Spa Garden View',
    floor: 2,
    amenities: [
      'Smart Digital Lock',
      'Hydrotherapy Tub',
      'Private Yoga Deck',
      'Direct Spa Access',
      'Herbal Apothecary Bar',
      'Complimentary Massage Credit',
      'High-Speed Wi-Fi',
    ],
    images: [
      'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'AVAILABLE',
    isFeatured: false,
  },
  {
    roomNumber: '301',
    name: 'Royal Sovereign Suite',
    category: 'LUXURY_SUITE',
    tagline: 'Our signature penthouse suite with private butler, dining salon, and terrace',
    description:
      'The pinnacle of Grand Royal hospitality. Spanning 1,450 sq ft across the crown floor, the Royal Sovereign Suite offers a grand salon, 6-seat private dining room, wrap-around panoramic terrace, Italian marble jacuzzi, and dedicated 24-hour personal butler.',
    pricePerNight: 1250,
    capacity: 4,
    sizeSqFt: 1450,
    bedType: '1 Emperor King + Living Salon',
    viewType: '360° Estate & Sea View',
    floor: 3,
    amenities: [
      'Smart Digital Lock',
      'Dedicated 24/7 Butler',
      'Private Dining Salon',
      'Wrap-around Terrace',
      'Marble Jacuzzi',
      'Chauffeur Rolls-Royce Transfer',
      'Private Bar & Cellar',
      'Executive Lounge Access',
    ],
    images: [
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'AVAILABLE',
    isFeatured: true,
  },
  {
    roomNumber: '302',
    name: 'Imperial Penthouse Suite',
    category: 'LUXURY_SUITE',
    tagline: 'Architectural masterpiece featuring private plunge pool and skylight lounge',
    description:
      'A bespoke residence soaring above the resort canopy. Enjoy a heated rooftop plunge pool, fireplace parlor, hand-selected fine art, private chef tasting option, and seamless contactless smart-lock entry.',
    pricePerNight: 1580,
    capacity: 4,
    sizeSqFt: 1780,
    bedType: '1 Emperor King + Guest Suite',
    viewType: 'Panoramic Skyline & Ocean',
    floor: 3,
    amenities: [
      'Smart Digital Lock',
      'Private Heated Plunge Pool',
      'Fireplace Parlor',
      'Private Chef On-Call',
      'Dedicated Butler',
      'Chauffeur Transfer',
      'Walk-in Dressing Gallery',
      'In-Suite Spa Room',
    ],
    images: [
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'AVAILABLE',
    isFeatured: true,
  },
  {
    roomNumber: '303',
    name: 'Maharaja Villa Suite',
    category: 'LUXURY_SUITE',
    tagline: 'Private walled sanctuary with manicured pavilion and bespoke gold interiors',
    description:
      'A celebration of regal heritage and modern quiet luxury. Encompassing a private courtyard garden, arched veranda, soaking pavilion, grand four-poster bed, and custom concierge itinerary planning.',
    pricePerNight: 1390,
    capacity: 5,
    sizeSqFt: 1620,
    bedType: '1 Four-Poster King + 1 Queen',
    viewType: 'Private Courtyard & Pool',
    floor: 3,
    amenities: [
      'Smart Digital Lock',
      'Private Walled Courtyard',
      'Dedicated Butler',
      'Outdoor Soaking Pavilion',
      'Private Library Lounge',
      'Chauffeur Airport Transfer',
      'Complimentary Fine Dining Credit',
    ],
    images: [
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'AVAILABLE',
    isFeatured: false,
  },
  {
    roomNumber: '304',
    name: 'Crown Conservatory Suite',
    category: 'LUXURY_SUITE',
    tagline: 'Glass-walled sky sanctuary designed for intimate celebrations and retreats',
    description:
      'Bathed in uninterrupted daylight inside a custom bronze conservatory frame, this suite offers private sunset dining, soaking tub overlooking the resort illuminated by lanterns, and rare vintage bar selections.',
    pricePerNight: 1180,
    capacity: 3,
    sizeSqFt: 1320,
    bedType: '1 King Bed + Lounge Salon',
    viewType: 'Lantern Garden & Ocean',
    floor: 3,
    amenities: [
      'Smart Digital Lock',
      'Glass Conservatory Lounge',
      'Sunset Soaking Tub',
      'Dedicated Butler',
      'Private Wine Cellar',
      'Club Lounge Access',
      'Complimentary Spa Ritual',
    ],
    images: [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80',
    ],
    status: 'MAINTENANCE',
    isFeatured: false,
  },
];

async function main() {
  console.log('✦ Seeding Grand Royal database...');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const receptionHash = await bcrypt.hash('Reception@123', 10);
  const guestHash = await bcrypt.hash('Guest@123', 10);

  // Sample PIN hashes (plaintext never stored in DB)
  const demoPinHash1 = await bcrypt.hash('482915', 10);
  const demoPinHash2 = await bcrypt.hash('739104', 10);
  const demoPinHash3 = await bcrypt.hash('615283', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@grandroyal.com' },
    update: {},
    create: {
      customerId: 'GR-STAFF-0001',
      name: 'Victoria Sterling',
      email: 'admin@grandroyal.com',
      phone: '+1 800 555 0101',
      passwordHash: adminHash,
      role: 'ADMIN',
      address: 'Grand Royal Executive Wing',
    },
  });

  const receptionist = await prisma.user.upsert({
    where: { email: 'reception@grandroyal.com' },
    update: {},
    create: {
      customerId: 'GR-STAFF-0002',
      name: 'Claire Beaumont',
      email: 'reception@grandroyal.com',
      phone: '+1 800 555 0102',
      passwordHash: receptionHash,
      role: 'RECEPTIONIST',
      address: 'Grand Royal Front Desk',
    },
  });

  const guest1 = await prisma.user.upsert({
    where: { email: 'arjun.mehta@example.com' },
    update: {},
    create: {
      customerId: 'GR-CUST-0001',
      name: 'Arjun Mehta',
      email: 'arjun.mehta@example.com',
      phone: '+1 415 555 0184',
      passwordHash: guestHash,
      role: 'CUSTOMER',
      idProofType: 'Passport',
      idProofNumber: 'P9823412',
      address: 'San Francisco, CA',
    },
  });

  const guest2 = await prisma.user.upsert({
    where: { email: 'elena.rossi@example.com' },
    update: {},
    create: {
      customerId: 'GR-CUST-0002',
      name: 'Elena Rossi',
      email: 'elena.rossi@example.com',
      phone: '+1 212 555 0149',
      passwordHash: guestHash,
      role: 'CUSTOMER',
      idProofType: 'Passport',
      idProofNumber: 'IT442819',
      address: 'New York, NY',
    },
  });

  const guest3 = await prisma.user.upsert({
    where: { email: 'julian.park@example.com' },
    update: {},
    create: {
      customerId: 'GR-CUST-0003',
      name: 'Julian Park',
      email: 'julian.park@example.com',
      phone: '+1 310 555 0172',
      passwordHash: guestHash,
      role: 'CUSTOMER',
      idProofType: 'Driver License',
      idProofNumber: 'CA8819204',
      address: 'Los Angeles, CA',
    },
  });

  const createdRooms = {};
  for (const roomData of ROOMS) {
    const room = await prisma.room.upsert({
      where: { roomNumber: roomData.roomNumber },
      update: {},
      create: {
        ...roomData,
        amenities: JSON.stringify(roomData.amenities),
        images: JSON.stringify(roomData.images),
      },
    });
    createdRooms[roomData.roomNumber] = room;
  }

  // Only seed bookings if empty so repeated runs stay idempotent
  const existingBookings = await prisma.booking.count();
  if (existingBookings === 0) {
    // 1. Checked-in guest (Active Smart Lock)
    const b1 = await prisma.booking.create({
      data: {
        bookingCode: 'GR-BK-2026-0001',
        userId: guest1.id,
        roomId: createdRooms['202'].id,
        checkInDate: utcDate(-1),
        checkOutDate: utcDate(3),
        guests: 2,
        nights: 4,
        pricePerNight: 580,
        subtotal: 2320,
        taxes: 278.4,
        totalAmount: 2598.4,
        specialRequests: 'Late evening turndown and jasmine tea.',
        idVerified: true,
        verifiedById: receptionist.id,
        verifiedAt: utcDate(-1),
        status: 'CHECKED_IN',
        checkedInAt: utcDate(-1),
      },
    });
    await prisma.payment.create({
      data: {
        bookingId: b1.id,
        transactionRef: 'GR-TXN-SEED-0001',
        method: 'CARD',
        amount: 2598.4,
        status: 'PAID',
        cardLast4: '4242',
        paidAt: utcDate(-5),
      },
    });
    const l1 = await prisma.smartLock.create({
      data: {
        bookingId: b1.id,
        roomId: createdRooms['202'].id,
        pinHash: demoPinHash1,
        pinDeliveryStatus: 'SENT',
        pinDeliveryNote: 'Dispatched via SMTP',
        pinSentAt: utcDate(-5),
        status: 'ACTIVE',
        doorState: 'LOCKED',
        failedAttempts: 0,
        lastUnlockedAt: utcDate(0),
      },
    });

    // 2. Confirmed upcoming booking (Inactive Smart Lock awaiting check-in)
    const b2 = await prisma.booking.create({
      data: {
        bookingCode: 'GR-BK-2026-0002',
        userId: guest1.id,
        roomId: createdRooms['103'].id,
        checkInDate: utcDate(4),
        checkOutDate: utcDate(7),
        guests: 2,
        nights: 3,
        pricePerNight: 360,
        subtotal: 1080,
        taxes: 129.6,
        totalAmount: 1209.6,
        specialRequests: 'High floor preference, feather-free pillows.',
        status: 'CONFIRMED',
      },
    });
    await prisma.payment.create({
      data: {
        bookingId: b2.id,
        transactionRef: 'GR-TXN-SEED-0002',
        method: 'UPI',
        amount: 1209.6,
        status: 'PAID',
        paidAt: utcDate(-2),
      },
    });
    await prisma.smartLock.create({
      data: {
        bookingId: b2.id,
        roomId: createdRooms['103'].id,
        pinHash: demoPinHash2,
        pinDeliveryStatus: 'SENT',
        pinDeliveryNote: 'Dispatched via SMTP',
        pinSentAt: utcDate(-2),
        status: 'INACTIVE',
        doorState: 'LOCKED',
        failedAttempts: 0,
      },
    });

    // 3. Checked-in guest with LOCKED_OUT Smart Lock (to showcase Admin Emergency Alert immediately)
    const b3 = await prisma.booking.create({
      data: {
        bookingCode: 'GR-BK-2026-0003',
        userId: guest2.id,
        roomId: createdRooms['102'].id,
        checkInDate: utcDate(0),
        checkOutDate: utcDate(2),
        guests: 2,
        nights: 2,
        pricePerNight: 340,
        subtotal: 680,
        taxes: 81.6,
        totalAmount: 761.6,
        idVerified: true,
        verifiedById: admin.id,
        verifiedAt: utcDate(0),
        status: 'CHECKED_IN',
        checkedInAt: utcDate(0),
      },
    });
    await prisma.payment.create({
      data: {
        bookingId: b3.id,
        transactionRef: 'GR-TXN-SEED-0003',
        method: 'CARD',
        amount: 761.6,
        status: 'PAID',
        cardLast4: '8812',
        paidAt: utcDate(-3),
      },
    });
    const l3 = await prisma.smartLock.create({
      data: {
        bookingId: b3.id,
        roomId: createdRooms['102'].id,
        pinHash: demoPinHash3,
        pinDeliveryStatus: 'SENT',
        pinDeliveryNote: 'Dispatched via SMTP',
        pinSentAt: utcDate(-3),
        status: 'LOCKED_OUT',
        doorState: 'LOCKED',
        failedAttempts: 3,
        lockedOutAt: utcDate(0),
      },
    });

    // 4. Past completed booking (Expired PIN)
    const b4 = await prisma.booking.create({
      data: {
        bookingCode: 'GR-BK-2026-0004',
        userId: guest3.id,
        roomId: createdRooms['301'].id,
        checkInDate: utcDate(-12),
        checkOutDate: utcDate(-9),
        guests: 2,
        nights: 3,
        pricePerNight: 1250,
        subtotal: 3750,
        taxes: 450,
        totalAmount: 4200,
        idVerified: true,
        verifiedById: receptionist.id,
        verifiedAt: utcDate(-12),
        status: 'CHECKED_OUT',
        checkedInAt: utcDate(-12),
        checkedOutAt: utcDate(-9),
      },
    });
    await prisma.payment.create({
      data: {
        bookingId: b4.id,
        transactionRef: 'GR-TXN-SEED-0004',
        method: 'NET_BANKING',
        amount: 4200,
        status: 'PAID',
        paidAt: utcDate(-18),
      },
    });
    await prisma.smartLock.create({
      data: {
        bookingId: b4.id,
        roomId: createdRooms['301'].id,
        pinHash: demoPinHash1,
        pinDeliveryStatus: 'SENT',
        pinDeliveryNote: 'Dispatched via SMTP',
        pinSentAt: utcDate(-18),
        status: 'EXPIRED',
        doorState: 'LOCKED',
        failedAttempts: 0,
      },
    });

    // 5. Today's arrival (Confirmed booking checking in today for Phase 2 front desk too)
    const b5 = await prisma.booking.create({
      data: {
        bookingCode: 'GR-BK-2026-0005',
        userId: guest3.id,
        roomId: createdRooms['203'].id,
        checkInDate: utcDate(0),
        checkOutDate: utcDate(5),
        guests: 3,
        nights: 5,
        pricePerNight: 610,
        subtotal: 3050,
        taxes: 366,
        totalAmount: 3416,
        specialRequests: 'Airport pickup requested for 3:00 PM.',
        status: 'CONFIRMED',
      },
    });
    await prisma.payment.create({
      data: {
        bookingId: b5.id,
        transactionRef: 'GR-TXN-SEED-0005',
        method: 'CARD',
        amount: 3416,
        status: 'PAID',
        cardLast4: '9011',
        paidAt: utcDate(-4),
      },
    });
    await prisma.smartLock.create({
      data: {
        bookingId: b5.id,
        roomId: createdRooms['203'].id,
        pinHash: demoPinHash2,
        pinDeliveryStatus: 'SENT',
        pinDeliveryNote: 'Dispatched via SMTP',
        pinSentAt: utcDate(-4),
        status: 'INACTIVE',
        doorState: 'LOCKED',
        failedAttempts: 0,
      },
    });

    // 6. Cancelled booking
    const b6 = await prisma.booking.create({
      data: {
        bookingCode: 'GR-BK-2026-0006',
        userId: guest2.id,
        roomId: createdRooms['201'].id,
        checkInDate: utcDate(10),
        checkOutDate: utcDate(12),
        guests: 2,
        nights: 2,
        pricePerNight: 540,
        subtotal: 1080,
        taxes: 129.6,
        totalAmount: 1209.6,
        status: 'CANCELLED',
      },
    });
    await prisma.payment.create({
      data: {
        bookingId: b6.id,
        transactionRef: 'GR-TXN-SEED-0006',
        method: 'CARD',
        amount: 1209.6,
        status: 'REFUNDED',
        cardLast4: '8812',
        paidAt: utcDate(-8),
      },
    });
    await prisma.cancellation.create({
      data: {
        bookingId: b6.id,
        requestedById: guest2.id,
        reason: 'Flight itinerary rescheduled by airline.',
        refundPercent: 100,
        refundAmount: 1209.6,
        status: 'REFUNDED',
        processedAt: utcDate(-6),
      },
    });

    // Lock Access Logs
    await prisma.lockAccessLog.createMany({
      data: [
        {
          smartLockId: l1.id,
          bookingId: b1.id,
          roomId: createdRooms['202'].id,
          eventType: 'PIN_GENERATED',
          actorRole: 'SYSTEM',
          actorEmail: 'system@grandroyal.com',
          details: 'Generated hashed 6-digit PIN upon booking confirmation.',
        },
        {
          smartLockId: l1.id,
          bookingId: b1.id,
          roomId: createdRooms['202'].id,
          eventType: 'PIN_ACTIVATED',
          actorRole: 'RECEPTIONIST',
          actorEmail: 'reception@grandroyal.com',
          details: 'Guest identity verified and checked in. PIN activated.',
        },
        {
          smartLockId: l1.id,
          bookingId: b1.id,
          roomId: createdRooms['202'].id,
          eventType: 'ACCESS_GRANTED',
          actorRole: 'CUSTOMER',
          actorEmail: 'arjun.mehta@example.com',
          details: 'Room 202 unlocked via verified Smart Lock PIN.',
        },
        {
          smartLockId: l3.id,
          bookingId: b3.id,
          roomId: createdRooms['102'].id,
          eventType: 'ACCESS_DENIED_WRONG_PIN',
          actorRole: 'CUSTOMER',
          actorEmail: 'elena.rossi@example.com',
          details: 'Incorrect PIN attempt (1/3) on Room 102.',
        },
        {
          smartLockId: l3.id,
          bookingId: b3.id,
          roomId: createdRooms['102'].id,
          eventType: 'ACCESS_DENIED_WRONG_PIN',
          actorRole: 'CUSTOMER',
          actorEmail: 'elena.rossi@example.com',
          details: 'Incorrect PIN attempt (2/3) on Room 102.',
        },
        {
          smartLockId: l3.id,
          bookingId: b3.id,
          roomId: createdRooms['102'].id,
          eventType: 'LOCKED_OUT',
          actorRole: 'CUSTOMER',
          actorEmail: 'elena.rossi@example.com',
          details: '3 consecutive wrong PIN attempts on Room 102. Emergency lockout engaged and Admin notified.',
        },
      ],
    });

    // Featured Guest Feedback
    await prisma.feedback.createMany({
      data: [
        {
          userId: guest3.id,
          bookingId: b4.id,
          rating: 5,
          title: 'Unparalleled poise and seamless digital entry',
          comment:
            'The Royal Sovereign Suite exceeded every expectation. From the private chauffeur pickup to receiving our encrypted smart door PIN directly in our inbox, every moment felt effortless.',
          isFeatured: true,
        },
        {
          userId: guest1.id,
          bookingId: b1.id,
          rating: 5,
          title: 'Architectural calm and gracious service',
          comment:
            'Morning light across the Emerald Lagoon is unforgettable. Grand Royal balances old-world five-star craftsmanship with truly thoughtful modern privacy.',
          isFeatured: true,
        },
        {
          userId: guest2.id,
          rating: 5,
          title: 'A sanctuary of quiet luxury',
          comment:
            'Every detail — from the botanical spa rituals to the deep forest-green and champagne-gold suites — feels deliberately curated rather than mass-produced.',
          isFeatured: true,
        },
      ],
    });

    // Notifications
    await prisma.notification.createMany({
      data: [
        {
          recipientRole: 'ADMIN',
          type: 'EMERGENCY_LOCKOUT',
          severity: 'CRITICAL',
          title: 'Emergency Lockout — Room 102',
          message:
            '3 failed PIN attempts detected on booking GR-BK-2026-0003 (Elena Rossi). Door is locked out awaiting verification.',
          bookingId: b3.id,
          roomId: createdRooms['102'].id,
          isRead: false,
        },
        {
          recipientRole: 'ALL_STAFF',
          type: 'NEW_BOOKING',
          severity: 'INFO',
          title: 'Arrival Today — GR-BK-2026-0005',
          message: 'Julian Park is scheduled to check in to Room 203 today. Airport pickup at 3:00 PM.',
          bookingId: b5.id,
          roomId: createdRooms['203'].id,
          isRead: false,
        },
        {
          recipientRole: 'ADMIN',
          type: 'CANCELLATION',
          severity: 'WARNING',
          title: 'Cancelled — GR-BK-2026-0006',
          message: 'Elena Rossi cancelled Room 201. Full refund processed.',
          bookingId: b6.id,
          roomId: createdRooms['201'].id,
          isRead: true,
        },
      ],
    });

    // Contact inquiry
    await prisma.contactInquiry.create({
      data: {
        name: 'Marcus Vance',
        email: 'marcus.vance@example.com',
        phone: '+1 617 555 0123',
        subject: 'Private Anniversary Terrace Dinner',
        message:
          'We are planning a three-night stay in the Imperial Penthouse next month and would love to arrange a candlelit terrace dinner.',
        status: 'NEW',
      },
    });
  }

  console.log('✦ Seed complete!');
  console.log('  Admin:        admin@grandroyal.com / Admin@123');
  console.log('  Receptionist: reception@grandroyal.com / Reception@123');
  console.log('  Customer:     arjun.mehta@example.com / Guest@123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
