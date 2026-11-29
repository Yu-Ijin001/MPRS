import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, resolveAssetPath } from '../../../services/utils.js';

const GALLERY_ITEMS = [
  { img: 'images/gallery-overview.jpg', title: 'Resort Overview & Pool Area', sub: 'Spacious two-story resort with outdoor pavilion & pools' },
  { img: 'images/gallery-pool.jpg', title: 'Main Swimming Pool & Kiddie Pool', sub: 'Crystal-clear pool with built-in circular kiddie section' },
  { img: 'images/gallery-pavilion.jpg', title: 'Covered Pavilion & Event Area', sub: 'Tables and chairs ready for birthdays, reunions & gatherings' },
  { img: 'images/gallery-videoke.jpg', title: 'Videoke & Billiards Lounge', sub: 'Unlimited singing and pool table entertainment' },
  { img: 'images/gallery-room1.jpg', title: 'Air-Conditioned Family Room 1', sub: 'Comfortable double-deck beds with fresh linens' },
  { img: 'images/gallery-room2.jpg', title: 'Air-Conditioned Family Room 2', sub: 'Clean, cool sleeping quarters for large groups' },
  { img: 'images/gallery-kitchen.jpg', title: 'Kitchen, Stove & Water Dispenser', sub: 'Free use of gas stove, refrigerator & hot/cold dispenser' },
  { img: 'images/gallery-parking.jpg', title: 'Gated Entrance & Parking Area', sub: 'Private gated compound for your vehicles and peace of mind' }
];

export function HomeView({ onStartBooking, onNavigate, onOpenLightbox, onOpenStatusTracker }) {
  const { resortInfo, facilities, isDateBooked, isDatePending } = useResortData();
  const [slideIdx, setSlideIdx] = useState(0);
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  const changeHomeMonth = (delta) => {
    let m = calMonth + delta;
    let y = calYear;
    if (m > 11) {
      m = 0;
      y += 1;
    } else if (m < 0) {
      m = 11;
      y -= 1;
    }
    setCalMonth(m);
    setCalYear(y);
  };

  const downpaymentAmount = Math.round(
    (resortInfo.packagePrice || 15000) * ((resortInfo.downpaymentPercent || 30) / 100)
  );

  const currentSlide = GALLERY_ITEMS[slideIdx] || GALLERY_ITEMS[0];

  return (
    <div>
      {/* Hero Banner */}
      <div className="hero-banner">
        <div>
          <span
            style={{
              background: 'rgba(255,255,255,0.18)',
              padding: '5px 14px',
              borderRadius: '99px',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.6px'
            }}
          >
            ✨ EXCLUSIVE 1-BOOKING-PER-DAY SANCTUARY • RODRIGUEZ, RIZAL
          </span>
          <h2>Experience Private Tropical Relaxation at Michael’s Private Resort</h2>
          <p>
            Rent the entire resort exclusively for your family, barkada, or company event! Enjoy a full 22-hour stay (2:00 PM check-in to 12:00 NN check-out next day) with swimming pools, air-conditioned bedrooms, pavilion, billiards, and unlimited videoke.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn btn-accent" onClick={onStartBooking}>
              📅 Check Dates & Book Now
            </button>
            <button
              className="btn btn-outline"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
              onClick={() => onNavigate('reservations')}
            >
              🧾 View My Bookings
            </button>
            {onOpenStatusTracker && (
              <button
                className="btn btn-outline"
                style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
                onClick={onOpenStatusTracker}
              >
                🔎 Track Booking Status
              </button>
            )}
          </div>
        </div>

        <div className="hero-price-box">
          <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.9 }}>
            All-In 22-Hour Exclusive Package
          </div>
          <div className="price">{formatPHP(resortInfo.packagePrice || 15000)}</div>
          <div className="duration">2:00 PM Check-In → 12:00 NN Next Day</div>
          <div
            style={{
              fontSize: '0.8rem',
              background: 'rgba(255,255,255,0.15)',
              padding: '8px 12px',
              borderRadius: 8,
              marginBottom: 14
            }}
          >
            Reserve today for only <strong>{formatPHP(downpaymentAmount)}</strong> ({resortInfo.downpaymentPercent || 30}% Downpayment)
          </div>
          <button className="btn btn-accent" style={{ width: '100%' }} onClick={onStartBooking}>
            ⚡ Reserve Date Now
          </button>
        </div>
      </div>

      {/* Interactive Resort Tour Carousel */}
      <div className="card mb-24" style={{ overflow: 'hidden' }}>
        <div className="card-header">
          <div>
            <h3>🎞️ Interactive Resort Tour & Inclusions</h3>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Browse high-resolution photos or click any image to open the full-screen Lightbox viewer
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSlideIdx((slideIdx - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length)}
            >
              ❮ Prev
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSlideIdx((slideIdx + 1) % GALLERY_ITEMS.length)}
            >
              Next ❯
            </button>
          </div>
        </div>
        <div className="card-body">
          <div
            style={{
              position: 'relative',
              borderRadius: 14,
              overflow: 'hidden',
              height: 340,
              cursor: 'pointer',
              background: '#0f172a'
            }}
            onClick={() => onOpenLightbox && onOpenLightbox(GALLERY_ITEMS, slideIdx)}
          >
            <img
              src={resolveAssetPath(currentSlide.img)}
              alt={currentSlide.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                padding: '20px 24px',
                background: 'linear-gradient(transparent, rgba(6,24,40,0.9))',
                color: '#fff'
              }}
            >
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{currentSlide.title}</div>
              <div style={{ fontSize: '0.86rem', opacity: 0.9 }}>{currentSlide.sub}</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
            {GALLERY_ITEMS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSlideIdx(idx)}
                style={{
                  width: idx === slideIdx ? 26 : 10,
                  height: 10,
                  borderRadius: 99,
                  border: 'none',
                  background: idx === slideIdx ? '#0a4d68' : '#cbd5e1',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                title={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Photo Gallery Grid */}
      <div className="card mb-24">
        <div className="card-header">
          <div>
            <h3>📸 Actual Resort Photo Gallery</h3>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              Click any photo to zoom in full-screen
            </p>
          </div>
          <span className="badge badge-info">100% Exclusive Access</span>
        </div>
        <div className="card-body">
          <div className="resort-gallery-grid">
            {GALLERY_ITEMS.map((item, idx) => (
              <div
                className="gallery-card"
                key={idx}
                style={{ cursor: 'pointer' }}
                onClick={() => onOpenLightbox && onOpenLightbox(GALLERY_ITEMS, idx)}
              >
                <img src={resolveAssetPath(item.img)} alt={item.title} loading="lazy" />
                <div className="gallery-caption">
                  <h4>{item.title}</h4>
                  <p>{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Facilities Status */}
      <div className="card mb-24">
        <div className="card-header">
          <div>
            <h3>🏡 Package Inclusions & Live Facility Status</h3>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              All facilities below are included in your {formatPHP(resortInfo.packagePrice || 15000)} exclusive package
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={onStartBooking}>
            Book Your Date →
          </button>
        </div>
        <div className="card-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 16
            }}
          >
            {facilities.map((f) => (
              <div
                key={f.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 16,
                  background: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: '1.6rem' }}>{f.icon}</span>
                    <span className={`badge ${f.status === 'Available' ? 'badge-confirmed' : 'badge-pending'}`}>
                      {f.status}
                    </span>
                  </div>
                  <h4 style={{ fontSize: '0.96rem', marginBottom: 4 }}>{f.name}</h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{f.description}</p>
                </div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)' }}>
                  👥 Capacity: {f.capacity}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Combined Side-by-Side: Live Availability Calendar + Google Maps Pin Location */}
      {(() => {
        const exactPinLocation =
          "Michael's Private Resort, Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City";
        const geocodeTarget = 'Beverly Hills St., Palmera Spring 4, Caloocan City';
        const exactCoords = '14.7593962,121.0387011';
        const embedQuery = encodeURIComponent(`${exactCoords} (${exactPinLocation})`);
        const searchPinQuery = encodeURIComponent(geocodeTarget);
        const googleMapsPinUrl = `https://www.google.com/maps/search/?api=1&query=${searchPinQuery}`;
        const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${exactCoords}`;
        const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${embedQuery}&ll=${exactCoords}&t=&z=18&ie=UTF8&iwloc=B&output=embed`;

        const firstDay = new Date(calYear, calMonth, 1).getDay();
        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

        return (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 24,
              alignItems: 'stretch',
              marginBottom: 24
            }}
          >
            {/* Left Card: Live Availability Calendar */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div className="card-header">
                <div>
                  <h3>📅 Live Availability Calendar</h3>
                  <p className="text-muted" style={{ fontSize: '0.82rem' }}>
                    {new Date(calYear, calMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => changeHomeMonth(-1)}>
                    ←
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => changeHomeMonth(1)}>
                    →
                  </button>
                </div>
              </div>
              <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5, fontSize: '0.78rem' }}>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} style={{ fontWeight: 700, textAlign: 'center', color: '#64748b', padding: 4 }}>
                      {d}
                    </div>
                  ))}
                  {Array.from({ length: firstDay }).map((_, i) => (
                    <div key={`empty-${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const d = i + 1;
                    const dStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    const booked = isDateBooked && isDateBooked(dStr);
                    const pending = isDatePending && isDatePending(dStr);
                    return (
                      <div
                        key={dStr}
                        onClick={() => !booked && !pending && onStartBooking && onStartBooking()}
                        style={{
                          padding: '9px 4px',
                          textAlign: 'center',
                          borderRadius: 6,
                          fontWeight: 700,
                          cursor: booked || pending ? 'default' : 'pointer',
                          background: booked ? '#fee2e2' : pending ? '#fef3c7' : '#f0fdf4',
                          color: booked ? '#991b1b' : pending ? '#92400e' : '#166534'
                        }}
                        title={booked ? 'Booked' : pending ? 'Pending' : 'Available — Click to book'}
                      >
                        {d}
                      </div>
                    );
                  })}
                </div>
                <button className="btn btn-primary" style={{ width: '100%', marginTop: 16 }} onClick={onStartBooking}>
                  Reserve an Available Date →
                </button>
              </div>
            </div>

            {/* Right Card: Interactive Google Maps Pin Location */}
            <div className="card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ fontSize: '0.98rem' }}>📍 {exactPinLocation}</h3>
                  <p className="text-muted" style={{ fontSize: '0.8rem' }}>
                    Click below to open the exact pin or turn-by-turn directions in Google Maps
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <a
                    href={googleMapsPinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    📍 Open Pin ↗
                  </a>
                  <a
                    href={googleMapsDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    🚗 Directions
                  </a>
                </div>
              </div>
              <div style={{ position: 'relative', width: '100%', flex: 1, minHeight: 320, background: '#e2e8f0' }}>
                <iframe
                  title={exactPinLocation}
                  src={googleMapsEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0, display: 'block', position: 'absolute', inset: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

window.MPRHomeView = { HomeView };
