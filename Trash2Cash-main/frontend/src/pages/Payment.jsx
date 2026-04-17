import { CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { DataState } from '../components/DataState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Payment() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [plan, setPlan] = useState(null);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [state, setState] = useState({ loading: true, error: '' });
  const [form, setForm] = useState({
    cardholder_name: user?.full_name || '',
    card_number: '',
    expiry_date: '',
    cvv: ''
  });

  useEffect(() => {
    endpoints.plan(planId)
      .then((data) => setPlan(data.plan))
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, [planId]);

  const cardBrand = useMemo(() => {
    const digits = form.card_number.replace(/\D/g, '');
    if (digits.startsWith('4')) return 'Visa';
    if (/^5[1-5]/.test(digits)) return 'Mastercard';
    return 'Credit Card';
  }, [form.card_number]);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    try {
      const data = await endpoints.checkout({ ...form, plan_id: Number(planId) });
      const nextUser = { ...user, plan_id: data.plan.plan_id };
      setUser(nextUser);
      localStorage.setItem('trash2cash_user', JSON.stringify(nextUser));
      setSuccess(true);
      setMessage(`${data.plan.name} is now active on your account.`);
      window.setTimeout(() => navigate('/dashboard'), 1600);
    } catch (error) {
      setMessage(error.message);
      setSuccess(false);
    }
  };

  return (
    <div className="page">
      <section className="page-heading">
        <span className="eyebrow">Secure checkout</span>
        <h1>Finish your subscription upgrade with card payment.</h1>
      </section>

      <DataState loading={state.loading} error={state.error}>
        {plan && (
          <section className="payment-layout">
            <article className="panel glass payment-plan-card">
              <span className="eyebrow">Selected plan</span>
              <h2>{plan.name}</h2>
              <strong>{Number(plan.price).toLocaleString()} EGP</strong>
              <p>{plan.benefits}</p>
              <div className="plan-detail-list">
                <div><span>Monthly bag limit</span><strong>{plan.monthly_bag_limit}</strong></div>
                <div><span>Max weight per bag</span><strong>{plan.max_weight_per_bag} kg</strong></div>
                <div><span>Plan bonus</span><strong>{plan.bonus_percentage}%</strong></div>
                <div><span>Status after payment</span><strong>Active</strong></div>
              </div>
              <div className="checkout-trust glass">
                <ShieldCheck size={18} />
                <span>Card details are validated and only the last 4 digits are stored.</span>
              </div>
            </article>

            <form className="panel glass payment-form" onSubmit={submit}>
              <div className="section-title">
                <div>
                  <h2><CreditCard /> Payment details</h2>
                  <small>{cardBrand}</small>
                </div>
              </div>

              {message && <div className={success ? 'toast glass success-box' : 'error-box'}>{message}</div>}

              <div className="card-preview">
                <span>{cardBrand}</span>
                <strong>{formatCardNumber(form.card_number) || '•••• •••• •••• ••••'}</strong>
                <div>
                  <small>{form.cardholder_name || 'CARDHOLDER NAME'}</small>
                  <small>{form.expiry_date || 'MM/YY'}</small>
                </div>
              </div>

              <div className="form-grid">
                <label className="span-2">
                  <span>Cardholder name</span>
                  <input
                    value={form.cardholder_name}
                    onChange={(event) => setForm({ ...form, cardholder_name: event.target.value })}
                    required
                  />
                </label>
                <label className="span-2">
                  <span>Card number</span>
                  <input
                    inputMode="numeric"
                    maxLength={19}
                    placeholder="4242 4242 4242 4242"
                    value={formatCardNumber(form.card_number)}
                    onChange={(event) => setForm({ ...form, card_number: event.target.value.replace(/\D/g, '').slice(0, 16) })}
                    required
                  />
                </label>
                <label>
                  <span>Expiry date</span>
                  <input
                    placeholder="MM/YY"
                    maxLength={5}
                    value={form.expiry_date}
                    onChange={(event) => setForm({ ...form, expiry_date: formatExpiry(event.target.value) })}
                    required
                  />
                </label>
                <label>
                  <span>CVV</span>
                  <input
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="123"
                    value={form.cvv}
                    onChange={(event) => setForm({ ...form, cvv: event.target.value.replace(/\D/g, '').slice(0, 4) })}
                    required
                  />
                </label>
              </div>

              <button className="primary-btn" type="submit">
                {success ? <><CheckCircle2 size={18} /> Payment complete</> : `Pay ${Number(plan.price).toLocaleString()} EGP`}
              </button>
            </form>
          </section>
        )}
      </DataState>
    </div>
  );
}

function formatCardNumber(value) {
  return String(value || '')
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

function formatExpiry(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
