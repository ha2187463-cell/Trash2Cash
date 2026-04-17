import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { DataState } from '../components/DataState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Plans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [state, setState] = useState({ loading: true, error: '' });

  useEffect(() => {
    endpoints.plans()
      .then((data) => setPlans(data.plans.filter((plan) => plan.is_active)))
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, []);

  return (
    <div className="page narrow">
      <section className="page-heading">
        <span className="eyebrow">Plans & pricing</span>
        <h1>Choose how much impact you want to route each month.</h1>
      </section>
      <DataState loading={state.loading} error={state.error}>
        <div className="plans-preview full">
          {plans.map((plan) => (
            <article className="plan-card glass" key={plan.plan_id}>
              <span>{plan.name}</span>
              <strong>{Number(plan.price).toLocaleString()} EGP</strong>
              <p>{plan.benefits}</p>
              <small>{plan.monthly_bag_limit} bags per month</small>
              <small>{plan.max_weight_per_bag} kg per bag</small>
              <small>{plan.bonus_percentage}% plan bonus</small>
              <Link className="primary-btn" to={`/payment/${plan.plan_id}`} state={!user ? { from: { pathname: `/payment/${plan.plan_id}` } } : undefined}>Select Plan</Link>
            </article>
          ))}
        </div>
      </DataState>
    </div>
  );
}
