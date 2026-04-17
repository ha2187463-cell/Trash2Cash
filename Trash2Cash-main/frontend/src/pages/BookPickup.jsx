import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { endpoints } from '../api/client.js';
import { DataState } from '../components/DataState.jsx';

export default function BookPickup() {
  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [bagItems, setBagItems] = useState([{ category_id: '', weight: '' }]);
  const [booking, setBooking] = useState({ area_id: '', pickup_date: '', pickup_time: '', address: '' });
  const [quote, setQuote] = useState(null);
  const [message, setMessage] = useState('');
  const [state, setState] = useState({ loading: true, error: '' });

  useEffect(() => {
    Promise.all([endpoints.categories(), endpoints.areas()])
      .then(([categoryData, areaData]) => {
        setCategories(categoryData.categories);
        setAreas(areaData.areas);
      })
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, []);

  const normalizedItems = useMemo(() => bagItems
    .filter((item) => item.category_id && item.weight)
    .map((item) => ({ category_id: Number(item.category_id), weight: Number(item.weight) })), [bagItems]);

  const updateItem = (index, key, value) => {
    setBagItems((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
  };

  const requestQuote = async () => {
    setMessage('');
    const data = await endpoints.quoteBag({ items: normalizedItems });
    setQuote(data.quote);
  };

  const submitBag = async () => {
    setMessage('');
    const data = await endpoints.createBag({ items: normalizedItems });
    setQuote(data.quote);
    setMessage(`Bag submitted. You earned ${data.quote.total_points} points.`);
  };

  const submitBooking = async (event) => {
    event.preventDefault();
    setMessage('');
    const data = await endpoints.createBooking({ ...booking, area_id: Number(booking.area_id) });
    setMessage(`Pickup #${data.booking.booking_id} scheduled.`);
    setBooking({ area_id: '', pickup_date: '', pickup_time: '', address: '' });
  };

  return (
    <div className="page">
      <section className="page-heading">
        <span className="eyebrow">Book pickup</span>
        <h1>Submit a bag, see live points, then reserve a pickup slot.</h1>
      </section>

      <DataState loading={state.loading} error={state.error}>
        <section className="split-grid align-start">
          <article className="panel glass">
            <h2>Recyclable bag</h2>
            <div className="stack">
              {bagItems.map((item, index) => (
                <div className="item-row" key={index}>
                  <select value={item.category_id} onChange={(event) => updateItem(index, 'category_id', event.target.value)}>
                    <option value="">Category</option>
                    {categories.map((category) => <option key={category.category_id} value={category.category_id}>{category.name}</option>)}
                  </select>
                  <input type="number" min="0.1" step="0.1" placeholder="kg" value={item.weight} onChange={(event) => updateItem(index, 'weight', event.target.value)} />
                  <button className="icon-btn" onClick={() => setBagItems((items) => items.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={16} /></button>
                </div>
              ))}
              <button className="ghost-btn" onClick={() => setBagItems((items) => [...items, { category_id: '', weight: '' }])}><Plus size={16} /> Add item</button>
              <div className="button-row">
                <button className="ghost-btn" onClick={requestQuote} disabled={!normalizedItems.length}>Quote points</button>
                <button className="primary-btn" onClick={submitBag} disabled={!normalizedItems.length}>Submit bag</button>
              </div>
            </div>
            {quote && (
              <div className="quote-box">
                <strong>{quote.total_points} pts</strong>
                <span>{quote.total_weight} kg · {quote.base_points} base · {quote.plan_bonus_points} plan bonus</span>
                {quote.bonuses.map((bonus) => <small key={bonus.key}>{bonus.label}: +{bonus.points}</small>)}
              </div>
            )}
          </article>

          <form className="panel glass" onSubmit={submitBooking}>
            <h2>Pickup details</h2>
            <div className="form-grid one">
              <label><span>Service area</span><select value={booking.area_id} onChange={(event) => setBooking({ ...booking, area_id: event.target.value })} required><option value="">Choose area</option>{areas.map((area) => <option key={area.area_id} value={area.area_id}>{area.area_name}, {area.city} · {area.delivery_fee} EGP</option>)}</select></label>
              <label><span>Date</span><input type="date" value={booking.pickup_date} onChange={(event) => setBooking({ ...booking, pickup_date: event.target.value })} required /></label>
              <label><span>Time</span><input type="time" value={booking.pickup_time} onChange={(event) => setBooking({ ...booking, pickup_time: event.target.value })} required /></label>
              <label><span>Pickup address</span><textarea rows={4} value={booking.address} onChange={(event) => setBooking({ ...booking, address: event.target.value })} required /></label>
            </div>
            <button className="primary-btn" type="submit">Schedule pickup</button>
          </form>
        </section>
        {message && <div className="toast glass">{message}</div>}
      </DataState>
    </div>
  );
}

