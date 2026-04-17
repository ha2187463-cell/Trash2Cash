import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { endpoints } from '../api/client.js';
import { DataState } from '../components/DataState.jsx';

export default function TrackPickup() {
  const [bookings, setBookings] = useState([]);
  const [selected, setSelected] = useState('');
  const [tracked, setTracked] = useState(null);
  const [state, setState] = useState({ loading: true, error: '' });

  useEffect(() => {
    endpoints.bookings()
      .then((data) => setBookings(data.bookings))
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, []);

  const track = async () => {
    const data = await endpoints.track(selected);
    setTracked(data.booking);
  };

  return (
    <div className="page narrow">
      <section className="page-heading">
        <span className="eyebrow">Track pickup</span>
        <h1>Follow a scheduled recycling pickup from dispatch to completion.</h1>
      </section>
      <DataState loading={state.loading} error={state.error}>
        <article className="panel glass">
          <div className="item-row">
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">Select booking</option>
              {bookings.map((booking) => <option key={booking.booking_id} value={booking.booking_id}>#{booking.booking_id} · {booking.pickup_date} · {booking.status}</option>)}
            </select>
            <button className="primary-btn" onClick={track} disabled={!selected}><Search size={16} /> Track</button>
          </div>

          {tracked && (
            <div className="tracking-card">
              <h2>Pickup #{tracked.booking_id}</h2>
              <div className="status-rail">
                {['scheduled', 'assigned', 'on_the_way', 'completed'].map((status) => (
                  <span className={tracked.status === status ? 'active' : ''} key={status}>{status.replaceAll('_', ' ')}</span>
                ))}
              </div>
              <p>{tracked.address}</p>
              <div className="details-grid">
                <span>Truck <strong>{tracked.plate_number || 'Pending'}</strong></span>
                <span>Driver <strong>{tracked.driver_name || 'Pending'}</strong></span>
                <span>ETA <strong>{tracked.estimated_arrival || 'To be assigned'}</strong></span>
                <span>Area <strong>{tracked.area_name}, {tracked.city}</strong></span>
              </div>
            </div>
          )}
        </article>
      </DataState>
    </div>
  );
}

