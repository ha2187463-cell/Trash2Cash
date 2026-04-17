import { z } from 'zod';
import { getPool, sql } from '../config/db.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const bookingSchema = z.object({
  body: z.object({
    area_id: z.number().int().positive(),
    pickup_date: z.string().min(8),
    pickup_time: z.string().min(4),
    address: z.string().min(5)
  })
});

export const adminBookingSchema = z.object({
  body: z.object({
    truck_id: z.number().int().positive().nullable().optional(),
    pickup_date: z.string().min(8).optional(),
    pickup_time: z.string().min(4).optional(),
    address: z.string().min(5).optional(),
    status: z.string().min(2).optional(),
    estimated_arrival: z.string().nullable().optional()
  })
});

export const listServiceAreas = asyncHandler(async (req, res) => {
  const pool = await getPool();
  const includeInactive = req.user?.role === 'admin' && req.query.includeInactive === 'true';
  const result = await pool.request().query(`
    SELECT area_id, area_name, city, is_active, delivery_fee
    FROM Service_Areas
    ${includeInactive ? '' : 'WHERE is_active = 1'}
    ORDER BY city, area_name
  `);
  res.json({ areas: result.recordset });
});

export const createBooking = asyncHandler(async (req, res) => {
  const { area_id, pickup_date, pickup_time, address } = req.validated.body;
  const pool = await getPool();

  const areaResult = await pool
    .request()
    .input('areaId', sql.Int, area_id)
    .query('SELECT area_id FROM Service_Areas WHERE area_id = @areaId AND is_active = 1');

  if (!areaResult.recordset.length) {
    throw new ApiError(400, 'Selected area is not currently served.');
  }

  const truckResult = await pool
    .request()
    .input('areaId', sql.Int, area_id)
    .query(`
      SELECT TOP 1 t.truck_id
      FROM Trucks t
      JOIN Truck_Areas ta ON ta.truck_id = t.truck_id
      WHERE ta.area_id = @areaId
        AND t.current_status IN ('available', 'assigned')
      ORDER BY CASE WHEN t.current_status = 'available' THEN 0 ELSE 1 END, t.truck_id
    `);

  const truckId = truckResult.recordset[0]?.truck_id || null;
  const result = await pool
    .request()
    .input('userId', sql.Int, req.user.user_id)
    .input('truckId', sql.Int, truckId)
    .input('areaId', sql.Int, area_id)
    .input('pickupDate', sql.Date, pickup_date)
    .input('pickupTime', sql.VarChar(8), pickup_time)
    .input('address', sql.NVarChar(500), address)
    .query(`
      INSERT INTO Bookings (user_id, truck_id, area_id, pickup_date, pickup_time, address, status, estimated_arrival)
      OUTPUT inserted.*
      VALUES (@userId, @truckId, @areaId, @pickupDate, @pickupTime, @address, 'scheduled', NULL)
    `);

  await pool
    .request()
    .input('userId', sql.Int, req.user.user_id)
    .input('title', sql.NVarChar(160), 'Pickup scheduled')
    .input('message', sql.NVarChar(sql.MAX), 'Your recycling pickup is on the calendar.')
    .input('type', sql.NVarChar(40), 'booking')
    .query(`
      INSERT INTO Notifications (user_id, title, message, type)
      VALUES (@userId, @title, @message, @type)
    `);

  res.status(201).json({ booking: result.recordset[0] });
});

export const listMyBookings = asyncHandler(async (req, res) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('userId', sql.Int, req.user.user_id)
    .query(`
      SELECT b.*, t.plate_number, t.driver_name, sa.area_name, sa.city
      FROM Bookings b
      LEFT JOIN Trucks t ON t.truck_id = b.truck_id
      LEFT JOIN Service_Areas sa ON sa.area_id = b.area_id
      WHERE b.user_id = @userId
      ORDER BY b.pickup_date DESC, b.pickup_time DESC
    `);
  res.json({ bookings: result.recordset });
});

export const trackBooking = asyncHandler(async (req, res) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('bookingId', sql.Int, Number(req.params.bookingId))
    .input('userId', sql.Int, req.user.user_id)
    .input('isAdmin', sql.Bit, req.user.role === 'admin')
    .query(`
      SELECT b.*, t.plate_number, t.driver_name, t.current_status AS truck_status, sa.area_name, sa.city
      FROM Bookings b
      LEFT JOIN Trucks t ON t.truck_id = b.truck_id
      LEFT JOIN Service_Areas sa ON sa.area_id = b.area_id
      WHERE b.booking_id = @bookingId AND (b.user_id = @userId OR @isAdmin = 1)
    `);

  if (!result.recordset.length) {
    throw new ApiError(404, 'Booking not found.');
  }

  res.json({ booking: result.recordset[0] });
});

export const updateBooking = asyncHandler(async (req, res) => {
  const body = req.validated.body;
  const pool = await getPool();
  const existing = await pool
    .request()
    .input('bookingId', sql.Int, Number(req.params.bookingId))
    .query('SELECT * FROM Bookings WHERE booking_id = @bookingId');

  if (!existing.recordset.length) {
    throw new ApiError(404, 'Booking not found.');
  }

  const booking = { ...existing.recordset[0], ...body };
  const result = await pool
    .request()
    .input('bookingId', sql.Int, Number(req.params.bookingId))
    .input('truckId', sql.Int, booking.truck_id)
    .input('pickupDate', sql.Date, booking.pickup_date)
    .input('pickupTime', sql.VarChar(8), booking.pickup_time)
    .input('address', sql.NVarChar(500), booking.address)
    .input('status', sql.NVarChar(40), booking.status)
    .input('estimatedArrival', sql.NVarChar(80), booking.estimated_arrival)
    .query(`
      UPDATE Bookings
      SET truck_id = @truckId,
          pickup_date = @pickupDate,
          pickup_time = @pickupTime,
          address = @address,
          status = @status,
          estimated_arrival = @estimatedArrival,
          updated_at = SYSUTCDATETIME()
      OUTPUT inserted.*
      WHERE booking_id = @bookingId
    `);

  res.json({ booking: result.recordset[0] });
});

