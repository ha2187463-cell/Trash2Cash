import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { endpoints } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [plans, setPlans] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    plan_id: ''
  });

  useEffect(() => {
    endpoints.plans().then((data) => setPlans(data.plans.filter((plan) => plan.is_active))).catch(() => {});
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await register({ ...form, plan_id: Number(form.plan_id || plans[0]?.plan_id) });
      navigate(location.state?.from?.pathname || '/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="auth-page">
      <form className="auth-card glass wide" onSubmit={submit}>
        <span className="eyebrow">Create your recycling profile</span>
        <h1>Register</h1>
        {error && <div className="error-box">{error}</div>}
        <div className="form-grid">
          <label><span>Full name</span><input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} required /></label>
          <label><span>Email</span><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
          <label><span>Phone</span><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required /></label>
          <label><span>Plan</span><select value={form.plan_id} onChange={(event) => setForm({ ...form, plan_id: event.target.value })}>{plans.map((plan) => <option value={plan.plan_id} key={plan.plan_id}>{plan.name}</option>)}</select></label>
          <label className="span-2"><span>Address</span><input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} required /></label>
          <label className="span-2"><span>Password</span><input type="password" minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
        </div>
        <button className="primary-btn" type="submit">Create account</button>
        <p>Already registered? <Link to="/login" state={location.state}>Login</Link></p>
      </form>
    </section>
  );
}
