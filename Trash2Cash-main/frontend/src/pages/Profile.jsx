import { CalendarClock, ShieldCheck, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import { endpoints } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Profile() {
  const { setUser } = useAuth();
  const [message, setMessage] = useState('');
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    address: ''
  });

  useEffect(() => {
    endpoints.profileDetails()
      .then((data) => {
        setProfile(data.profile);
        setForm({
          full_name: data.profile.full_name,
          phone: data.profile.phone,
          address: data.profile.address
        });
      })
      .catch(() => {});
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    const data = await endpoints.profile(form);
    setUser(data.user);
    localStorage.setItem('trash2cash_user', JSON.stringify(data.user));
    setProfile((current) => ({
      ...current,
      ...data.user
    }));
    setMessage('Profile updated.');
  };

  return (
    <div className="page narrow">
      <section className="page-heading">
        <span className="eyebrow">Profile</span>
        <h1>Keep your account details current and review your active subscription.</h1>
      </section>

      <section className="split-grid align-start">
        <form className="panel glass" onSubmit={submit}>
          <div className="form-grid">
            <label><span>Full name</span><input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} required /></label>
            <label><span>Phone</span><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required /></label>
            <label><span>Email</span><input value={profile?.email || ''} disabled /></label>
            <label><span>Total points</span><input value={profile?.total_points || 0} disabled /></label>
            <label className="span-2"><span>Address</span><textarea rows={4} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} required /></label>
          </div>
          <button className="primary-btn" type="submit">Save profile</button>
        </form>

        <article className="panel glass current-plan-card">
          <span className="eyebrow">Current subscribed plan</span>
          <h2><WalletCards /> {profile?.plan_name || 'No active plan'}</h2>
          <div className="plan-detail-list">
            <div><span>Monthly bag limit</span><strong>{profile?.monthly_bag_limit ?? '-'}</strong></div>
            <div><span>Max weight per bag</span><strong>{profile?.max_weight_per_bag ? `${profile.max_weight_per_bag} kg` : '-'}</strong></div>
            <div><span>Plan status</span><strong>{profile?.subscription_status || profile?.status || '-'}</strong></div>
            <div><span>Subscription start</span><strong>{profile?.subscription_started_at ? new Date(profile.subscription_started_at).toLocaleDateString() : 'Not available'}</strong></div>
          </div>
          <div className="checkout-trust glass">
            <ShieldCheck size={18} />
            <span>Plan changes are only available through the Plans page checkout flow.</span>
          </div>
          <div className="checkout-trust glass">
            <CalendarClock size={18} />
            <span>{profile?.benefits || 'Your active subscription benefits are managed by the admin dashboard.'}</span>
          </div>
        </article>
      </section>

      {message && <div className="toast glass">{message}</div>}
    </div>
  );
}
