import { Award, Coins, History, Store } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { endpoints } from '../api/client.js';
import { DataState } from '../components/DataState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Rewards() {
  const { user, setUser } = useAuth();
  const [data, setData] = useState({
    history: [],
    achievements: [],
    partners: [],
    redemptions: []
  });
  const [state, setState] = useState({ loading: true, error: '' });
  const [message, setMessage] = useState('');
  const [redeemingId, setRedeemingId] = useState(null);

  const refresh = async () => {
    const [rewardData, partnerData, redemptionData] = await Promise.all([
      endpoints.rewards(),
      endpoints.partners(),
      endpoints.redemptions()
    ]);

    setData({
      history: rewardData.history,
      achievements: rewardData.achievements,
      partners: partnerData.partners,
      redemptions: redemptionData.redemptions
    });
  };

  useEffect(() => {
    refresh()
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, []);

  const totals = useMemo(() => ({
    liveOffers: data.partners.reduce((sum, partner) => sum + partner.offers.length, 0),
    redemptions: data.redemptions.length
  }), [data.partners, data.redemptions]);

  const redeem = async (offer) => {
    setRedeemingId(offer.offer_id);
    try {
      const result = await endpoints.redeemOffer(offer.offer_id);
      const nextUser = { ...user, total_points: result.remaining_points };
      setUser(nextUser);
      localStorage.setItem('trash2cash_user', JSON.stringify(nextUser));
      setMessage(result.confirmation_message);
      await refresh();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setRedeemingId(null);
    }
  };

  return (
    <div className="page">
      <section className="page-heading">
        <span className="eyebrow">Rewards</span>
        <h1>Redeem your recycling points with curated partners and track every reward you unlock.</h1>
      </section>

      <DataState loading={state.loading} error={state.error}>
        <section className="stats-grid rewards-stats">
          <article className="stat-card glass">
            <span>Available points</span>
            <strong>{user.total_points.toLocaleString()}</strong>
            <small>Ready for redemption</small>
          </article>
          <article className="stat-card glass">
            <span>Live partner offers</span>
            <strong>{totals.liveOffers}</strong>
            <small>Database-managed rewards</small>
          </article>
          <article className="stat-card glass">
            <span>Redemptions</span>
            <strong>{totals.redemptions}</strong>
            <small>Your claim history</small>
          </article>
          <article className="stat-card glass">
            <span>Achievements</span>
            <strong>{data.achievements.length}</strong>
            <small>Badges earned so far</small>
          </article>
        </section>

        {message && <div className="toast glass">{message}</div>}

        <section className="split-grid">
          <article className="panel glass">
            <h2><Coins /> Points history</h2>
            <div className="table-lite">
              {data.history.map((entry) => (
                <div key={entry.reward_id}>
                  <span>{entry.reason}</span>
                  <strong className={entry.points < 0 ? 'text-danger' : ''}>
                    {entry.points > 0 ? '+' : ''}{entry.points} pts
                  </strong>
                  <small>{new Date(entry.created_at).toLocaleDateString()}</small>
                </div>
              ))}
              {data.history.length === 0 && <p className="muted">No points yet.</p>}
            </div>
          </article>
          <article className="panel glass">
            <h2><Award /> Achievement badges</h2>
            <div className="achievement-grid">
              {data.achievements.map((achievement) => (
                <div className="mini-card glass" key={achievement.achievement_id}>
                  <strong>{achievement.title}</strong>
                  <span>{achievement.description}</span>
                </div>
              ))}
              {data.achievements.length === 0 && <p className="muted">Submit bags to unlock achievements.</p>}
            </div>
          </article>
        </section>

        <section className="panel glass">
          <div className="section-title">
            <h2><Store /> Partner marketplace</h2>
            <small>Browse active partners, compare offers, and redeem instantly.</small>
          </div>
          <div className="partner-grid">
            {data.partners.map((partner) => (
              <article className="partner-card" key={partner.partner_id}>
                <img alt={partner.name} src={partner.logo_url || 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=600&q=80'} />
                <div className="partner-card-copy">
                  <div className="badge-row">
                    <span>{partner.category}</span>
                    <span>{partner.active_offers} offers</span>
                  </div>
                  <h3>{partner.name}</h3>
                  <p>{partner.description}</p>
                  <div className="partner-meta">
                    <small>{partner.contact_email || 'Premium partner'}</small>
                    <small>{partner.phone || 'Offer available in app'}</small>
                  </div>
                  <div className="offer-stack">
                    {partner.offers.map((offer) => (
                      <div className="offer-row" key={offer.offer_id}>
                        <div>
                          <strong>{offer.title}</strong>
                          <small>{offer.description}</small>
                        </div>
                        <div className="offer-action">
                          <strong>{offer.points_required} pts</strong>
                          <button
                            className="primary-btn small"
                            disabled={!offer.can_redeem || redeemingId === offer.offer_id}
                            onClick={() => redeem(offer)}
                            type="button"
                          >
                            {redeemingId === offer.offer_id ? 'Redeeming...' : offer.can_redeem ? 'Redeem' : `Need ${offer.points_shortfall}`}
                          </button>
                        </div>
                      </div>
                    ))}
                    {partner.offers.length === 0 && <p className="muted">No live offers from this partner right now.</p>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="panel glass">
          <div className="section-title">
            <h2><History /> Redemption history</h2>
            <small>Coupons, confirmations, and reward status updates.</small>
          </div>
          <div className="table-lite dense">
            {data.redemptions.map((redemption) => (
              <div key={redemption.redemption_id}>
                <span>{redemption.partner_name} | {redemption.title}</span>
                <strong>{redemption.points_used} pts</strong>
                <small>
                  {redemption.status} | {redemption.coupon_code || redemption.confirmation_code} | {new Date(redemption.redeemed_at).toLocaleDateString()}
                </small>
              </div>
            ))}
            {data.redemptions.length === 0 && <p className="muted">Your redeemed offers will appear here.</p>}
          </div>
        </section>
      </DataState>
    </div>
  );
}
