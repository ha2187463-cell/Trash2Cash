import { ArrowRight, Leaf, Recycle, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { endpoints } from '../api/client.js';
import { DataState } from '../components/DataState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Home() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [categories, setCategories] = useState([]);
  const [state, setState] = useState({ loading: true, error: '' });

  useEffect(() => {
    Promise.all([endpoints.plans(), endpoints.categories()])
      .then(([planData, categoryData]) => {
        setPlans(planData.plans.filter((plan) => plan.is_active));
        setCategories(categoryData.categories);
      })
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, []);

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-bg" />
        <div className="hero-copy">
          <span className="eyebrow">Recycling that pays back</span>
          <h1>Turn sorted waste into pickups, points, and visible impact.</h1>
          <p>Book a pickup, submit your recyclable bags, and watch every kilogram become rewards controlled by live platform rules.</p>
          <div className="hero-actions">
            <Link className="primary-btn" to={user ? '/book' : '/login'}>Start Recycling <ArrowRight size={18} /></Link>
            <Link className="ghost-btn" to="/plans">Explore plans</Link>
          </div>
        </div>
        <div className="impact-strip glass">
          <span><Recycle /> Live categories</span>
          <span><Truck /> Routed pickups</span>
          <span><Leaf /> Rewarded impact</span>
        </div>
      </section>

      <DataState loading={state.loading} error={state.error}>
        <section className="section-grid">
          <div>
            <span className="eyebrow">What the system rewards today</span>
            <h2>Waste values come directly from the database.</h2>
          </div>
          <div className="category-cloud">
            {categories.map((category) => (
              <article className="glass mini-card" key={category.category_id}>
                <strong>{category.name}</strong>
                <span>{category.points_per_kg} pts/kg</span>
              </article>
            ))}
          </div>
        </section>

        <section className="plans-preview">
          {plans.slice(0, 3).map((plan) => (
            <article className="plan-card glass" key={plan.plan_id}>
              <span>{plan.name}</span>
              <strong>{Number(plan.price).toLocaleString()} EGP</strong>
              <p>{plan.benefits}</p>
              <small>{plan.monthly_bag_limit} bags/mo | {plan.max_weight_per_bag} kg max | {plan.bonus_percentage}% bonus</small>
            </article>
          ))}
        </section>
      </DataState>
    </div>
  );
}
