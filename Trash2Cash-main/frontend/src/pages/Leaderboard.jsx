import { Crown, Medal, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { DataState } from '../components/DataState.jsx';

const periods = [
  { key: 'all-time', label: 'All-time' },
  { key: 'monthly', label: 'Monthly' }
];

export default function Leaderboard() {
  const [period, setPeriod] = useState('all-time');
  const [data, setData] = useState(null);
  const [state, setState] = useState({ loading: true, error: '' });

  useEffect(() => {
    setState({ loading: true, error: '' });
    endpoints.leaderboard(period)
      .then((leaderboardData) => setData(leaderboardData))
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, [period]);

  const podium = useMemo(() => {
    if (!data?.top_users?.length) {
      return [];
    }

    const byRank = new Map(data.top_users.slice(0, 3).map((user) => [user.rank, user]));
    return [2, 1, 3].map((rank) => byRank.get(rank)).filter(Boolean);
  }, [data]);

  return (
    <div className="page">
      <section className="page-heading">
        <span className="eyebrow">Leaderboard</span>
        <h1>The clean-impact rankings for the community's top recyclers.</h1>
      </section>

      <DataState loading={state.loading} error={state.error}>
        {data && (
          <>
            <section className="leaderboard-hero glass">
              <div>
                <span className="eyebrow">Ranking window</span>
                <h2>{data.period_label}</h2>
                <p>{data.participants} active recyclers are competing on points first, then recycled weight, then member seniority.</p>
              </div>
              <div className="period-switch">
                {periods.map((option) => (
                  <button
                    className={period === option.key ? 'active' : ''}
                    key={option.key}
                    onClick={() => setPeriod(option.key)}
                    type="button"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="leaderboard-podium">
              {podium.map((user) => (
                <article className={`leader-card glass place-${user.rank}`} key={user.user_id}>
                  <div className="leader-rank">
                    {user.rank === 1 ? <Crown size={18} /> : <Medal size={18} />}
                    <span>#{user.rank}</span>
                  </div>
                  <strong>{user.full_name}</strong>
                  <p>{user.points.toLocaleString()} pts</p>
                  <small>{Number(user.total_recycled_weight).toFixed(1)} kg recycled</small>
                  <div className="badge-row">
                    {user.badges.slice(0, 2).map((badge) => <span key={badge}>{badge}</span>)}
                  </div>
                </article>
              ))}
            </section>

            <section className="split-grid leaderboard-layout">
              <article className="panel glass">
                <div className="section-title">
                  <h2><Trophy /> Top 10 recyclers</h2>
                  <small>{data.period_label}</small>
                </div>
                <div className="leaderboard-list">
                  {data.top_users.map((user) => (
                    <div className={`leaderboard-row ${data.current_user?.user_id === user.user_id ? 'is-current' : ''}`} key={user.user_id}>
                      <div className="leaderboard-rank">#{user.rank}</div>
                      <div>
                        <strong>{user.full_name}</strong>
                        <small>{user.plan_name || 'Member'} | {user.total_bags} bags | {Number(user.total_recycled_weight).toFixed(1)} kg</small>
                      </div>
                      <div className="leaderboard-points">
                        <strong>{user.points.toLocaleString()}</strong>
                        <small>points</small>
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel glass current-rank-panel">
                <div className="section-title">
                  <h2><Sparkles size={18} /> Your standing</h2>
                  <small>Always visible, even outside the top 10.</small>
                </div>

                {data.current_user ? (
                  <div className="current-rank-card">
                    <span className="eyebrow">Current position</span>
                    <strong>#{data.current_user.rank}</strong>
                    <p>{data.current_user.full_name}</p>
                    <div className="current-rank-stats">
                      <div>
                        <small>Leaderboard points</small>
                        <strong>{data.current_user.points.toLocaleString()}</strong>
                      </div>
                      <div>
                        <small>Available balance</small>
                        <strong>{data.current_user.available_points.toLocaleString()}</strong>
                      </div>
                      <div>
                        <small>Recycled weight</small>
                        <strong>{Number(data.current_user.total_recycled_weight).toFixed(1)} kg</strong>
                      </div>
                      <div>
                        <small>Profile summary</small>
                        <strong>{data.current_user.total_bags} bags | {data.current_user.plan_name || 'Member'}</strong>
                      </div>
                    </div>
                    <div className="badge-row">
                      {data.current_user.badges.map((badge) => <span key={badge}>{badge}</span>)}
                    </div>
                    <small className="muted">
                      Member since {new Date(data.current_user.created_at).toLocaleDateString()}
                    </small>
                  </div>
                ) : (
                  <p className="muted">Your ranking will appear after your account joins the board.</p>
                )}

                <Link className="primary-btn" to="/rewards">Redeem points</Link>
              </article>
            </section>
          </>
        )}
      </DataState>
    </div>
  );
}
