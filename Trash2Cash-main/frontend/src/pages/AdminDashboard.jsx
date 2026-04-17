import { Bell, Boxes, CalendarDays, Gift, MapPinned, Settings2, Truck, UsersRound, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { endpoints } from '../api/client.js';
import { BarList } from '../components/BarList.jsx';
import { DataState } from '../components/DataState.jsx';
import { EntityEditor } from '../components/EntityEditor.jsx';
import { StatCard } from '../components/StatCard.jsx';

const tabs = [
  { key: 'overview', label: 'Overview', icon: Boxes },
  { key: 'plans', label: 'Plans', icon: WalletCards },
  { key: 'categories', label: 'Categories', icon: Boxes },
  { key: 'areas', label: 'Areas & Trucks', icon: Truck },
  { key: 'users', label: 'Users', icon: UsersRound },
  { key: 'bookings', label: 'Bookings', icon: CalendarDays },
  { key: 'partners', label: 'Partners & Rewards', icon: Gift },
  { key: 'settings', label: 'Rewards Rules', icon: Settings2 },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'reports', label: 'Reports', icon: MapPinned }
];

const emptyPlan = { name: '', monthly_bag_limit: 1, max_weight_per_bag: 1, price: 0, bonus_percentage: 0, benefits: '', is_active: true };
const emptyCategory = { name: '', points_per_kg: 0, is_active: true };
const emptyArea = { area_name: '', city: '', is_active: true, delivery_fee: 0 };
const emptyTruck = { plate_number: '', driver_name: '', current_status: 'available', current_area: '', area_ids: [] };
const emptyPartner = { name: '', description: '', category: '', logo_url: '', contact_email: '', phone: '', is_active: true };
const emptyOffer = {
  partner_id: '',
  title: '',
  description: '',
  points_required: 50,
  discount_type: 'percentage',
  discount_value: 10,
  coupon_code: '',
  expiry_date: '',
  is_active: true
};

export default function AdminDashboard() {
  const [active, setActive] = useState('overview');
  const [data, setData] = useState({
    overview: null,
    plans: [],
    categories: [],
    areas: [],
    trucks: [],
    users: [],
    bookings: [],
    bags: [],
    partners: [],
    partnerOffers: [],
    redemptions: [],
    settings: [],
    monthly: []
  });
  const [state, setState] = useState({ loading: true, error: '' });
  const [message, setMessage] = useState('');
  const [planForm, setPlanForm] = useState(emptyPlan);
  const [planEditId, setPlanEditId] = useState(null);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [categoryEditId, setCategoryEditId] = useState(null);
  const [areaForm, setAreaForm] = useState(emptyArea);
  const [areaEditId, setAreaEditId] = useState(null);
  const [truckForm, setTruckForm] = useState(emptyTruck);
  const [truckEditId, setTruckEditId] = useState(null);
  const [partnerForm, setPartnerForm] = useState(emptyPartner);
  const [partnerEditId, setPartnerEditId] = useState(null);
  const [offerForm, setOfferForm] = useState(emptyOffer);
  const [offerEditId, setOfferEditId] = useState(null);
  const [notification, setNotification] = useState({ user_id: '', title: '', message: '', type: 'system' });

  const refresh = async () => {
    const [
      overview,
      plans,
      categories,
      areas,
      trucks,
      users,
      bookings,
      bags,
      partners,
      partnerOffers,
      redemptions,
      settings,
      monthly
    ] = await Promise.all([
      endpoints.adminOverview(),
      endpoints.plans(),
      endpoints.categories(true),
      endpoints.areas(true),
      endpoints.trucks(),
      endpoints.adminUsers(),
      endpoints.adminBookings(),
      endpoints.adminBags(),
      endpoints.adminPartners(),
      endpoints.adminPartnerOffers(),
      endpoints.adminRedemptions(),
      endpoints.adminSettings(),
      endpoints.adminMonthly()
    ]);

    setData({
      overview,
      plans: plans.plans,
      categories: categories.categories,
      areas: areas.areas,
      trucks: trucks.trucks,
      users: users.users,
      bookings: bookings.bookings,
      bags: bags.bags,
      partners: partners.partners,
      partnerOffers: partnerOffers.offers,
      redemptions: redemptions.redemptions,
      settings: settings.settings,
      monthly: monthly.monthly
    });
  };

  useEffect(() => {
    refresh()
      .catch((error) => setState({ loading: false, error: error.message }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, []);

  const settingsMap = useMemo(() => data.settings.reduce((map, setting) => {
    map[setting.setting_key] = setting.setting_value;
    return map;
  }, {}), [data.settings]);

  const savePlan = async (event) => {
    event.preventDefault();
    planEditId ? await endpoints.updatePlan(planEditId, planForm) : await endpoints.createPlan(planForm);
    setPlanForm(emptyPlan);
    setPlanEditId(null);
    setMessage('Plan saved.');
    await refresh();
  };

  const saveCategory = async (event) => {
    event.preventDefault();
    categoryEditId ? await endpoints.updateCategory(categoryEditId, categoryForm) : await endpoints.createCategory(categoryForm);
    setCategoryForm(emptyCategory);
    setCategoryEditId(null);
    setMessage('Category saved.');
    await refresh();
  };

  const saveArea = async (event) => {
    event.preventDefault();
    areaEditId ? await endpoints.updateArea(areaEditId, areaForm) : await endpoints.createArea(areaForm);
    setAreaForm(emptyArea);
    setAreaEditId(null);
    setMessage('Service area saved.');
    await refresh();
  };

  const saveTruck = async (event) => {
    event.preventDefault();
    const payload = { ...truckForm, area_ids: truckForm.area_ids.map(Number) };
    truckEditId ? await endpoints.updateTruck(truckEditId, payload) : await endpoints.createTruck(payload);
    setTruckForm(emptyTruck);
    setTruckEditId(null);
    setMessage('Truck saved.');
    await refresh();
  };

  const savePartner = async (event) => {
    event.preventDefault();
    const payload = { ...partnerForm };
    partnerEditId ? await endpoints.updatePartner(partnerEditId, payload) : await endpoints.createPartner(payload);
    setPartnerForm(emptyPartner);
    setPartnerEditId(null);
    setMessage('Partner saved.');
    await refresh();
  };

  const saveOffer = async (event) => {
    event.preventDefault();
    if (!offerForm.partner_id) {
      setMessage('Select a partner before saving an offer.');
      return;
    }
    const payload = {
      ...offerForm,
      partner_id: Number(offerForm.partner_id),
      points_required: Number(offerForm.points_required),
      discount_value: offerForm.discount_value === '' || offerForm.discount_value === null ? null : Number(offerForm.discount_value)
    };
    offerEditId ? await endpoints.updatePartnerOffer(offerEditId, payload) : await endpoints.createPartnerOffer(payload);
    setOfferForm(emptyOffer);
    setOfferEditId(null);
    setMessage('Partner offer saved.');
    await refresh();
  };

  const updateSettings = async (event) => {
    event.preventDefault();
    await endpoints.adminUpdateSettings(settingsMap);
    setMessage('Reward rules updated.');
    await refresh();
  };

  const sendNotification = async (event) => {
    event.preventDefault();
    await endpoints.sendNotification({ ...notification, user_id: notification.user_id ? Number(notification.user_id) : null });
    setNotification({ user_id: '', title: '', message: '', type: 'system' });
    setMessage('Notification sent.');
  };

  const updateSettingValue = (key, value) => {
    setData((current) => ({
      ...current,
      settings: current.settings.map((setting) => setting.setting_key === key ? { ...setting, setting_value: value } : setting)
    }));
  };

  return (
    <div className="page admin-page">
      <section className="page-heading">
        <span className="eyebrow">Admin dashboard</span>
        <h1>Control platform data, routing, rewards, pricing, and operations.</h1>
      </section>

      <DataState loading={state.loading} error={state.error}>
        <div className="admin-layout">
          <aside className="admin-tabs glass">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return <button className={active === tab.key ? 'active' : ''} key={tab.key} onClick={() => setActive(tab.key)}><Icon size={16} />{tab.label}</button>;
            })}
          </aside>

          <section className="admin-content">
            {message && <div className="toast glass">{message}</div>}
            {active === 'overview' && <Overview data={data.overview} />}
            {active === 'plans' && (
              <AdminSection title="Plans & Pricing">
                <EntityEditor
                  title={planEditId ? 'Edit plan' : 'Create plan'}
                  fields={[
                    { name: 'name', label: 'Name' },
                    { name: 'monthly_bag_limit', label: 'Monthly bag limit', type: 'number', min: 1 },
                    { name: 'max_weight_per_bag', label: 'Max weight per bag', type: 'number', min: 0.1, step: 0.1 },
                    { name: 'price', label: 'Price', type: 'number', min: 0, step: 0.01 },
                    { name: 'bonus_percentage', label: 'Bonus percentage', type: 'number', min: 0, step: 0.01 },
                    { name: 'is_active', label: 'Status', type: 'checkbox' },
                    { name: 'benefits', label: 'Benefits', type: 'textarea', required: false }
                  ]}
                  values={planForm}
                  onChange={(name, value) => setPlanForm((form) => ({ ...form, [name]: value }))}
                  onSubmit={savePlan}
                />
                <Records rows={data.plans} columns={['name', 'price', 'monthly_bag_limit', 'max_weight_per_bag', 'bonus_percentage', 'is_active']} onEdit={(row) => { setPlanEditId(row.plan_id); setPlanForm({ ...row, price: Number(row.price), max_weight_per_bag: Number(row.max_weight_per_bag), bonus_percentage: Number(row.bonus_percentage) }); }} onDelete={(row) => endpoints.deletePlan(row.plan_id).then(refresh)} />
              </AdminSection>
            )}

            {active === 'categories' && (
              <AdminSection title="Waste Categories">
                <EntityEditor
                  title={categoryEditId ? 'Edit category' : 'Create category'}
                  fields={[
                    { name: 'name', label: 'Name' },
                    { name: 'points_per_kg', label: 'Points per kg', type: 'number', min: 0, step: 0.01 },
                    { name: 'is_active', label: 'Status', type: 'checkbox' }
                  ]}
                  values={categoryForm}
                  onChange={(name, value) => setCategoryForm((form) => ({ ...form, [name]: value }))}
                  onSubmit={saveCategory}
                />
                <Records rows={data.categories} columns={['name', 'points_per_kg', 'is_active']} onEdit={(row) => { setCategoryEditId(row.category_id); setCategoryForm({ ...row, points_per_kg: Number(row.points_per_kg) }); }} onDelete={(row) => endpoints.deleteCategory(row.category_id).then(refresh)} />
              </AdminSection>
            )}

            {active === 'areas' && (
              <AdminSection title="Service Areas & Trucks">
                <div className="split-grid align-start">
                  <EntityEditor
                    title={areaEditId ? 'Edit area' : 'Create area'}
                    fields={[
                      { name: 'area_name', label: 'Area name' },
                      { name: 'city', label: 'City' },
                      { name: 'delivery_fee', label: 'Delivery fee', type: 'number', min: 0, step: 0.01 },
                      { name: 'is_active', label: 'Status', type: 'checkbox' }
                    ]}
                    values={areaForm}
                    onChange={(name, value) => setAreaForm((form) => ({ ...form, [name]: value }))}
                    onSubmit={saveArea}
                  />
                  <TruckEditor
                    form={truckForm}
                    areas={data.areas}
                    editId={truckEditId}
                    setForm={setTruckForm}
                    onSubmit={saveTruck}
                  />
                </div>
                <Records rows={data.areas} columns={['area_name', 'city', 'delivery_fee', 'is_active']} onEdit={(row) => { setAreaEditId(row.area_id); setAreaForm({ ...row, delivery_fee: Number(row.delivery_fee) }); }} />
                <Records rows={data.trucks} columns={['plate_number', 'driver_name', 'current_status', 'current_area']} onEdit={(row) => { setTruckEditId(row.truck_id); setTruckForm({ ...row, area_ids: row.areas.map((area) => area.area_id) }); }} onDelete={(row) => endpoints.deleteTruck(row.truck_id).then(refresh)} />
              </AdminSection>
            )}

            {active === 'users' && (
              <AdminSection title="Users">
                <div className="table-wide">
                  {data.users.map((user) => (
                    <div className="record-row" key={user.user_id}>
                      <span>{user.full_name}<small>{user.email}</small></span>
                      <select value={user.plan_id || ''} onChange={(event) => endpoints.adminUpdateUser(user.user_id, { plan_id: Number(event.target.value) }).then(refresh)}>
                        {data.plans.map((plan) => <option value={plan.plan_id} key={plan.plan_id}>{plan.name}</option>)}
                      </select>
                      <select value={user.status} onChange={(event) => endpoints.adminUpdateUser(user.user_id, { status: event.target.value }).then(refresh)}>
                        <option value="active">active</option>
                        <option value="suspended">suspended</option>
                      </select>
                      <strong>{user.total_points} pts</strong>
                    </div>
                  ))}
                </div>
              </AdminSection>
            )}

            {active === 'bookings' && (
              <AdminSection title="Bookings">
                <div className="table-wide">
                  {data.bookings.map((booking) => (
                    <div className="record-row" key={booking.booking_id}>
                      <span>#{booking.booking_id}<small>{booking.full_name} · {booking.area_name}</small></span>
                      <select value={booking.truck_id || ''} onChange={(event) => endpoints.adminUpdateBooking(booking.booking_id, { truck_id: event.target.value ? Number(event.target.value) : null }).then(refresh)}>
                        <option value="">No truck</option>
                        {data.trucks.map((truck) => <option key={truck.truck_id} value={truck.truck_id}>{truck.plate_number}</option>)}
                      </select>
                      <select value={booking.status} onChange={(event) => endpoints.adminUpdateBooking(booking.booking_id, { status: event.target.value }).then(refresh)}>
                        {['scheduled', 'assigned', 'on_the_way', 'completed', 'cancelled'].map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                      <input type="datetime-local" onChange={(event) => endpoints.adminUpdateBooking(booking.booking_id, { estimated_arrival: event.target.value }).then(refresh)} />
                    </div>
                  ))}
                </div>
              </AdminSection>
            )}

            {active === 'partners' && (
              <AdminSection title="Partners, Offers, and Redemptions">
                <div className="split-grid align-start">
                  <EntityEditor
                    title={partnerEditId ? 'Edit partner' : 'Create partner'}
                    fields={[
                      { name: 'name', label: 'Partner name' },
                      { name: 'category', label: 'Category' },
                      { name: 'contact_email', label: 'Contact email', required: false },
                      { name: 'phone', label: 'Phone', required: false },
                      { name: 'logo_url', label: 'Logo URL', required: false },
                      { name: 'is_active', label: 'Status', type: 'checkbox' },
                      { name: 'description', label: 'Description', type: 'textarea' }
                    ]}
                    values={partnerForm}
                    onChange={(name, value) => setPartnerForm((form) => ({ ...form, [name]: value }))}
                    onSubmit={savePartner}
                  />
                  <EntityEditor
                    title={offerEditId ? 'Edit offer' : 'Create offer'}
                    fields={[
                      {
                        name: 'partner_id',
                        label: 'Partner',
                        type: 'select',
                        options: [{ value: '', label: 'Select partner' }, ...data.partners.map((partner) => ({ value: partner.partner_id, label: partner.name }))],
                        parseValue: (value) => value === '' ? '' : Number(value)
                      },
                      { name: 'title', label: 'Offer title' },
                      { name: 'points_required', label: 'Points required', type: 'number', min: 1 },
                      {
                        name: 'discount_type',
                        label: 'Discount type',
                        type: 'select',
                        options: [
                          { value: 'percentage', label: 'percentage' },
                          { value: 'fixed', label: 'fixed' },
                          { value: 'coupon', label: 'coupon' },
                          { value: 'benefit', label: 'benefit' },
                          { value: 'service', label: 'service' }
                        ]
                      },
                      { name: 'discount_value', label: 'Discount value', type: 'number', min: 0, step: 0.01, required: false },
                      { name: 'coupon_code', label: 'Coupon code', required: false },
                      { name: 'expiry_date', label: 'Expiry date', type: 'date', required: false },
                      { name: 'is_active', label: 'Status', type: 'checkbox' },
                      { name: 'description', label: 'Description', type: 'textarea' }
                    ]}
                    values={offerForm}
                    onChange={(name, value) => setOfferForm((form) => ({ ...form, [name]: value }))}
                    onSubmit={saveOffer}
                  />
                </div>

                <Records
                  rows={data.partners}
                  columns={['name', 'category', 'offer_count', 'redemption_count', 'is_active']}
                  onEdit={(row) => {
                    setPartnerEditId(row.partner_id);
                    setPartnerForm({
                      name: row.name,
                      description: row.description,
                      category: row.category,
                      logo_url: row.logo_url || '',
                      contact_email: row.contact_email || '',
                      phone: row.phone || '',
                      is_active: row.is_active
                    });
                  }}
                />

                <Records
                  rows={data.partnerOffers}
                  columns={['partner_name', 'title', 'points_required', 'discount_type', 'expiry_date', 'is_active']}
                  onEdit={(row) => {
                    setOfferEditId(row.offer_id);
                    setOfferForm({
                      partner_id: row.partner_id,
                      title: row.title,
                      description: row.description,
                      points_required: Number(row.points_required),
                      discount_type: row.discount_type,
                      discount_value: row.discount_value == null ? '' : Number(row.discount_value),
                      coupon_code: row.coupon_code || '',
                      expiry_date: row.expiry_date ? String(row.expiry_date).slice(0, 10) : '',
                      is_active: row.is_active
                    });
                  }}
                  onDelete={(row) => endpoints.deletePartnerOffer(row.offer_id).then(refresh)}
                />

                <div className="records glass">
                  {data.redemptions.map((redemption) => (
                    <div className="record-row redemption-row" key={redemption.redemption_id}>
                      <span>{redemption.full_name}<small>{redemption.email}</small></span>
                      <span>{redemption.partner_name}<small>{redemption.offer_title}</small></span>
                      <span>{redemption.points_used} pts<small>{new Date(redemption.redeemed_at).toLocaleDateString()}</small></span>
                      <select value={redemption.status} onChange={(event) => endpoints.updateRedemptionStatus(redemption.redemption_id, { status: event.target.value }).then(refresh)}>
                        {['pending', 'confirmed', 'fulfilled', 'cancelled'].map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </div>
                  ))}
                  {data.redemptions.length === 0 && <p className="muted">No redemptions yet.</p>}
                </div>
              </AdminSection>
            )}

            {active === 'settings' && (
              <AdminSection title="Rewards & Bonus Rules">
                <form className="panel glass" onSubmit={updateSettings}>
                  <div className="form-grid">
                    {data.settings.map((setting) => (
                      <label key={setting.setting_id}>
                        <span>{setting.setting_key.replaceAll('_', ' ')}</span>
                        <input value={setting.setting_value} onChange={(event) => updateSettingValue(setting.setting_key, event.target.value)} />
                      </label>
                    ))}
                  </div>
                  <button className="primary-btn" type="submit">Save rules</button>
                </form>
              </AdminSection>
            )}

            {active === 'notifications' && (
              <AdminSection title="Notifications">
                <form className="panel glass" onSubmit={sendNotification}>
                  <div className="form-grid">
                    <label><span>User</span><select value={notification.user_id} onChange={(event) => setNotification({ ...notification, user_id: event.target.value })}><option value="">All active users</option>{data.users.map((user) => <option key={user.user_id} value={user.user_id}>{user.full_name}</option>)}</select></label>
                    <label><span>Type</span><input value={notification.type} onChange={(event) => setNotification({ ...notification, type: event.target.value })} /></label>
                    <label className="span-2"><span>Title</span><input value={notification.title} onChange={(event) => setNotification({ ...notification, title: event.target.value })} required /></label>
                    <label className="span-2"><span>Message</span><textarea rows={4} value={notification.message} onChange={(event) => setNotification({ ...notification, message: event.target.value })} required /></label>
                  </div>
                  <button className="primary-btn" type="submit">Send notification</button>
                </form>
              </AdminSection>
            )}

            {active === 'reports' && <Reports data={data} />}
          </section>
        </div>
      </DataState>
    </div>
  );
}

function Overview({ data }) {
  if (!data) return null;
  return (
    <>
      <section className="stats-grid">
        <StatCard label="Users" value={data.stats.users} />
        <StatCard label="Bookings" value={data.stats.bookings} />
        <StatCard label="Recycled weight" value={`${Number(data.stats.recycled_weight).toFixed(1)} kg`} />
        <StatCard label="Points issued" value={data.stats.points_issued} />
        <StatCard label="Trucks" value={data.stats.trucks} />
        <StatCard label="Active areas" value={data.stats.active_areas} />
        <StatCard label="Active partners" value={data.stats.active_partners} />
        <StatCard label="Live partner offers" value={data.stats.active_partner_offers} />
        <StatCard label="Redemptions" value={data.stats.redemptions} />
      </section>
      <section className="split-grid">
        <article className="panel glass"><h2>Most active areas</h2><BarList rows={data.active_areas.map((row) => ({ name: `${row.area_name}, ${row.city}`, value: row.pickups }))} /></article>
        <article className="panel glass"><h2>Most common waste types</h2><BarList rows={data.waste_types.map((row) => ({ name: row.name, value: row.total_weight }))} /></article>
      </section>
    </>
  );
}

function AdminSection({ title, children }) {
  return (
    <div className="admin-section">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

function Records({ rows, columns, onEdit, onDelete }) {
  return (
    <div className="records glass">
      {rows.map((row, index) => (
        <div className="record-row" key={row.id || row.plan_id || row.category_id || row.area_id || row.truck_id || row.partner_id || row.offer_id || index}>
          {columns.map((column) => <span key={column}>{String(row[column] ?? '')}<small>{column.replaceAll('_', ' ')}</small></span>)}
          <div className="row-actions">
            <button className="ghost-btn" onClick={() => onEdit(row)}>Edit</button>
            {onDelete && <button className="ghost-btn danger" onClick={() => onDelete(row)}>Delete</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

function TruckEditor({ form, areas, editId, setForm, onSubmit }) {
  return (
    <form className="editor-form" onSubmit={onSubmit}>
      <h3>{editId ? 'Edit truck' : 'Create truck'}</h3>
      <div className="form-grid">
        <label><span>Plate number</span><input value={form.plate_number} onChange={(event) => setForm({ ...form, plate_number: event.target.value })} required /></label>
        <label><span>Driver</span><input value={form.driver_name} onChange={(event) => setForm({ ...form, driver_name: event.target.value })} required /></label>
        <label><span>Status</span><input value={form.current_status} onChange={(event) => setForm({ ...form, current_status: event.target.value })} required /></label>
        <label><span>Current area</span><input value={form.current_area || ''} onChange={(event) => setForm({ ...form, current_area: event.target.value })} /></label>
        <label className="span-2"><span>Reachable areas</span><select multiple value={form.area_ids.map(String)} onChange={(event) => setForm({ ...form, area_ids: Array.from(event.target.selectedOptions).map((option) => Number(option.value)) })}>{areas.map((area) => <option key={area.area_id} value={area.area_id}>{area.area_name}, {area.city}</option>)}</select></label>
      </div>
      <button className="primary-btn" type="submit">Save truck</button>
    </form>
  );
}

function Reports({ data }) {
  return (
    <AdminSection title="Reports">
      <section className="split-grid">
        <article className="panel glass">
          <h2>Monthly recycling</h2>
          <div className="table-lite">
            {data.monthly.map((row) => (
              <div key={row.month}>
                <span>{row.month}</span>
                <strong>{Number(row.recycled_weight).toFixed(1)} kg</strong>
                <small>{row.bags} bags · {row.points} pts</small>
              </div>
            ))}
          </div>
        </article>
        <article className="panel glass">
          <h2>Booking status</h2>
          <BarList rows={data.overview?.booking_statuses?.map((row) => ({ name: row.status, value: row.count })) || []} />
        </article>
      </section>
      <article className="panel glass">
        <h2>Bag ledger</h2>
        <div className="table-lite dense">
          {data.bags.slice(0, 12).map((bag) => (
            <div key={bag.bag_id}>
              <span>Bag #{bag.bag_id} · {bag.full_name}</span>
              <strong>{bag.total_weight} kg</strong>
              <small>{bag.total_points} pts · {bag.status}</small>
            </div>
          ))}
        </div>
      </article>
    </AdminSection>
  );
}
