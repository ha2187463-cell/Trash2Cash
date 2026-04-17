import { CalendarClock, Coins, Leaf, PackageCheck, ShoppingBag, TrendingUp, Trophy, WalletCards, Weight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { endpoints } from '../api/client.js';
import { AnimatedValue } from '../components/AnimatedValue.jsx';
import { BarList } from '../components/BarList.jsx';
import { DataState } from '../components/DataState.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const PIE_COLORS = ['#63d471', '#23c7bd', '#ffb84d', '#83e28e', '#6be0d8', '#ff8d72'];

export default function Dashboard() {
  const { theme } = useTheme();
  const [data, setData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [leaderboard, setLeaderboard] = useState(null);
  const [state, setState] = useState({ loading: true, error: '' });

  useEffect(() => {
    Promise.all([endpoints.dashboard(), endpoints.notifications(), endpoints.leaderboard('all-time')])
      .then(([dashboardData, notificationData, leaderboardData]) => {
        setData(dashboardData);
        setNotifications(notificationData.notifications);
        setLeaderboard(leaderboardData);
      })
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, []);

  return (
    <div className="page">
      <section className="page-heading">
        <span className="eyebrow">User dashboard</span>
        <h1>Your recycling activity, rewards, and scheduled pickups.</h1>
      </section>
      <DataState loading={state.loading} error={state.error}>
        {data && (
          <>
            <section className="stats-grid analytics-grid">
              <StatCard
                label="Total Points"
                value={<AnimatedValue value={data.analytics_overview.total_points} />}
                meta={`${data.stats.plan_name || 'Member plan'} | lifetime balance`}
                icon={WalletCards}
                trend={data.analytics_overview.monthly_growth_percentage}
                tone="accent"
              />
              <StatCard
                label="Points This Month"
                value={<AnimatedValue value={data.analytics_overview.points_this_month} />}
                meta={`${data.analytics_overview.previous_month_points.toLocaleString()} last month`}
                icon={Coins}
                tone="primary"
              />
              <StatCard
                label="Monthly Growth"
                value={`${data.analytics_overview.monthly_growth_percentage >= 0 ? '+' : ''}${data.analytics_overview.monthly_growth_percentage.toFixed(1)}%`}
                meta="Points vs previous month"
                icon={TrendingUp}
                tone="warm"
              />
              <StatCard
                label="Recycled Weight"
                value={<AnimatedValue value={data.analytics_overview.recycled_weight_this_month} formatter={(value) => `${value.toFixed(1)} kg`} />}
                meta={`${Number(data.analytics_overview.previous_month_recycled_weight).toFixed(1)} kg last month`}
                icon={Weight}
              />
              <StatCard
                label="Bags This Month"
                value={<AnimatedValue value={data.analytics_overview.total_bags_this_month} formatter={(value) => Math.round(value).toString()} />}
                meta={`${data.analytics_overview.previous_month_bags} last month`}
                icon={ShoppingBag}
              />
              <StatCard
                label="Active Pickups"
                value={<AnimatedValue value={data.stats.active_pickups} formatter={(value) => Math.round(value).toString()} />}
                meta="Scheduled, assigned, or on the way"
                icon={CalendarClock}
              />
            </section>

            <section className="split-grid">
              <article className="panel glass chart-panel">
                <div className="section-title">
                  <div>
                    <h2><TrendingUp /> Analytics Overview</h2>
                    <small>Rewards_History and Bags drive the monthly trends.</small>
                  </div>
                </div>
                <ChartState rows={data.analytics_series}>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={data.analytics_series}>
                      <defs>
                        <linearGradient id="pointsFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#63d471" stopOpacity={0.6} />
                          <stop offset="100%" stopColor="#63d471" stopOpacity={0.04} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke={theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(18,31,18,0.08)'} vertical={false} />
                      <XAxis dataKey="month_label" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle(theme)} />
                      <Legend />
                      <Area type="monotone" dataKey="points" stroke="#63d471" strokeWidth={3} fill="url(#pointsFill)" name="Points" />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartState>
              </article>
              <article className="panel glass">
                <h2>Waste mix</h2>
                <BarList rows={data.category_breakdown} labelKey="name" valueKey="weight" />
              </article>
              <article className="panel glass image-panel">
                <img alt="Recycling team sorting plastic bottles" src="https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=900&q=80" />
                <div>
                  <span className="eyebrow">Environmental impact</span>
                  <h2><Leaf /> {data.environmental_impact.co2_saved_kg} kg CO2 saved</h2>
                  <p>{data.environmental_impact.water_saved_liters} liters of water protected by your recycled volume.</p>
                </div>
              </article>
            </section>

            <section className="split-grid">
              <article className="panel glass chart-panel">
                <div className="section-title">
                  <div>
                    <h2><PackageCheck /> Monthly Bags</h2>
                    <small>Responsive view of bags submitted and weight by month.</small>
                  </div>
                </div>
                <ChartState rows={data.analytics_series}>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={data.analytics_series}>
                      <CartesianGrid stroke={theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(18,31,18,0.08)'} vertical={false} />
                      <XAxis dataKey="month_label" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle(theme)} />
                      <Legend />
                      <Bar dataKey="bags" radius={[8, 8, 0, 0]} fill="#23c7bd" name="Bags" />
                      <Bar dataKey="recycled_weight" radius={[8, 8, 0, 0]} fill="#ffb84d" name="Weight (kg)" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartState>
              </article>
              <article className="panel glass">
                <div className="section-title">
                  <h2><Trophy /> Leaderboard</h2>
                  <small>{leaderboard?.period_label || 'All time'}</small>
                </div>
                <div className="leaderboard-list compact">
                  {(leaderboard?.top_users || []).slice(0, 5).map((user) => (
                    <div className={`leaderboard-row ${leaderboard?.current_user?.user_id === user.user_id ? 'is-current' : ''}`} key={user.user_id}>
                      <div className="leaderboard-rank">#{user.rank}</div>
                      <div>
                        <strong>{user.full_name}</strong>
                        <small>{user.points.toLocaleString()} pts | {Number(user.total_recycled_weight).toFixed(1)} kg</small>
                      </div>
                    </div>
                  ))}
                </div>
                {leaderboard?.current_user && (
                  <div className="leaderboard-inline-card">
                    <span>Your rank</span>
                    <strong>#{leaderboard.current_user.rank}</strong>
                    <small>{leaderboard.current_user.points.toLocaleString()} pts | {leaderboard.current_user.plan_name || 'Member'}</small>
                  </div>
                )}
                <Link className="ghost-btn" to="/leaderboard">Open full leaderboard</Link>
              </article>
              <article className="panel glass">
                <h2>Recent bags</h2>
                <div className="table-lite">
                  {data.recent_bags.map((bag) => (
                    <div key={bag.bag_id}>
                      <span>Bag #{bag.bag_id}</span>
                      <strong>{bag.total_weight} kg</strong>
                      <small>{bag.status} | {bag.total_points} pts</small>
                    </div>
                  ))}
                  {data.recent_bags.length === 0 && <p className="muted">No bags submitted yet.</p>}
                </div>
              </article>
            </section>

            <section className="split-grid dashboard-bottom-grid">
              <article className="panel glass chart-panel">
                <div className="section-title">
                  <div>
                    <h2><Leaf /> Waste Distribution</h2>
                    <small>Category share based on total recycled weight.</small>
                  </div>
                </div>
                <ChartState rows={data.waste_distribution}>
                  <div className="pie-layout">
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={data.waste_distribution}
                          dataKey="weight"
                          nameKey="name"
                          innerRadius={72}
                          outerRadius={104}
                          paddingAngle={3}
                        >
                          {data.waste_distribution.map((entry, index) => (
                            <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle(theme)} formatter={(value) => [`${Number(value).toFixed(1)} kg`, 'Weight']} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pie-legend-list">
                      {data.waste_distribution.map((entry, index) => (
                        <div key={entry.name}>
                          <i style={{ background: PIE_COLORS[index % PIE_COLORS.length] }} />
                          <span>{entry.name}</span>
                          <strong>{entry.weight.toFixed(1)} kg</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </ChartState>
              </article>
              <article className="panel glass">
                <h2>Monthly summary</h2>
                <div className="table-lite">
                  {data.analytics_series.slice().reverse().slice(0, 6).map((month) => (
                    <div key={month.month_key}>
                      <span>{month.month_label}</span>
                      <strong>{month.points} pts</strong>
                      <small>{month.bags} bags | {month.recycled_weight.toFixed(1)} kg</small>
                    </div>
                  ))}
                  {data.analytics_series.length === 0 && <p className="muted">No monthly activity yet.</p>}
                </div>
              </article>
            </section>

            <section className="panel glass">
              <h2>Notifications</h2>
              <div className="table-lite">
                {notifications.slice(0, 5).map((notification) => (
                  <div key={notification.notification_id}>
                    <span>{notification.title}</span>
                    <small>{notification.message}</small>
                  </div>
                ))}
                {notifications.length === 0 && <p className="muted">No alerts yet.</p>}
              </div>
            </section>
          </>
        )}
      </DataState>
    </div>
  );
}

function ChartState({ rows, children }) {
  if (!rows?.length) {
    return <div className="chart-empty">No analytics data yet.</div>;
  }

  return children;
}

function tooltipStyle(theme) {
  return {
    background: theme === 'dark' ? 'rgba(16, 19, 15, 0.96)' : 'rgba(255, 255, 255, 0.96)',
    border: theme === 'dark' ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(18,31,18,0.12)',
    borderRadius: 8,
    color: theme === 'dark' ? '#f6fbf4' : '#161d16'
  };
}
