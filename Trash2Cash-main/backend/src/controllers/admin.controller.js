import { z } from 'zod';
import { getPool, sql } from '../config/db.js';
import { listSettings, upsertSetting } from '../services/settings.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const settingsSchema = z.object({
  body: z.object({
    settings: z.record(z.union([z.string(), z.number(), z.boolean()]))
  })
});

export const overview = asyncHandler(async (_req, res) => {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT
      (SELECT COUNT(*) FROM Users WHERE role = 'user') AS users,
      (SELECT COUNT(*) FROM Bookings) AS bookings,
      (SELECT ISNULL(SUM(total_weight), 0) FROM Bags) AS recycled_weight,
      (SELECT ISNULL(SUM(points), 0) FROM Rewards_History) AS points_issued,
      (SELECT COUNT(*) FROM Trucks) AS trucks,
      (SELECT COUNT(*) FROM Service_Areas WHERE is_active = 1) AS active_areas,
      (SELECT COUNT(*) FROM Partners WHERE is_active = 1) AS active_partners,
      (SELECT COUNT(*) FROM Partner_Offers WHERE is_active = 1 AND (expiry_date IS NULL OR expiry_date >= CAST(SYSUTCDATETIME() AS DATE))) AS active_partner_offers,
      (SELECT COUNT(*) FROM Redemptions) AS redemptions;

    SELECT TOP 6 sa.area_name, sa.city, COUNT(b.booking_id) AS pickups
    FROM Service_Areas sa
    LEFT JOIN Bookings b ON b.area_id = sa.area_id
    GROUP BY sa.area_name, sa.city
    ORDER BY pickups DESC;

    SELECT TOP 6 c.name, ISNULL(SUM(bi.weight), 0) AS total_weight
    FROM Categories c
    LEFT JOIN Bag_Items bi ON bi.category_id = c.category_id
    GROUP BY c.name
    ORDER BY total_weight DESC;

    SELECT status, COUNT(*) AS count
    FROM Bookings
    GROUP BY status;
  `);

  res.json({
    stats: result.recordsets[0][0],
    active_areas: result.recordsets[1],
    waste_types: result.recordsets[2],
    booking_statuses: result.recordsets[3]
  });
});

export const listAdminBookings = asyncHandler(async (_req, res) => {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT b.*, u.full_name, u.email, t.plate_number, t.driver_name, sa.area_name, sa.city
    FROM Bookings b
    JOIN Users u ON u.user_id = b.user_id
    LEFT JOIN Trucks t ON t.truck_id = b.truck_id
    LEFT JOIN Service_Areas sa ON sa.area_id = b.area_id
    ORDER BY b.pickup_date DESC, b.pickup_time DESC
  `);
  res.json({ bookings: result.recordset });
});

export const listAdminBags = asyncHandler(async (_req, res) => {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT b.*, u.full_name, u.email
    FROM Bags b
    JOIN Users u ON u.user_id = b.user_id
    ORDER BY b.created_at DESC
  `);
  res.json({ bags: result.recordset });
});

export const getSettings = asyncHandler(async (_req, res) => {
  res.json({ settings: await listSettings() });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const entries = Object.entries(req.validated.body.settings);
  const updated = [];
  for (const [key, value] of entries) {
    updated.push(await upsertSetting(key, value));
  }
  res.json({ settings: updated });
});

export const monthlyReport = asyncHandler(async (_req, res) => {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT FORMAT(created_at, 'yyyy-MM') AS month,
           SUM(total_weight) AS recycled_weight,
           SUM(total_points) AS points,
           COUNT(*) AS bags
    FROM Bags
    GROUP BY FORMAT(created_at, 'yyyy-MM')
    ORDER BY month DESC;
  `);
  res.json({ monthly: result.recordset });
});
