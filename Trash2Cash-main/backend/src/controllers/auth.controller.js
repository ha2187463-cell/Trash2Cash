import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getPool, sql } from '../config/db.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const registerSchema = z.object({
  body: z.object({
    full_name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(6),
    address: z.string().min(5),
    password: z.string().min(8),
    plan_id: z.number().int().positive().optional()
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1)
  })
});

function signToken(user) {
  return jwt.sign(
    {
      user_id: user.user_id,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function publicUser(user) {
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
    plan_id: user.plan_id,
    total_points: user.total_points,
    status: user.status,
    created_at: user.created_at
  };
}

export const register = asyncHandler(async (req, res) => {
  const { full_name, email, phone, address, password, plan_id } = req.validated.body;
  const pool = await getPool();

  const existing = await pool
    .request()
    .input('email', sql.NVarChar(255), email.toLowerCase())
    .query('SELECT user_id FROM Users WHERE email = @email');

  if (existing.recordset.length) {
    throw new ApiError(409, 'Email is already registered.');
  }

  let selectedPlanId = plan_id;
  if (!selectedPlanId) {
    const planResult = await pool.request().query(`
      SELECT TOP 1 plan_id
      FROM Plans
      WHERE is_active = 1
      ORDER BY price ASC, plan_id ASC
    `);
    selectedPlanId = planResult.recordset[0]?.plan_id;
  }

  if (!selectedPlanId) {
    throw new ApiError(400, 'No active plan is available.');
  }

  const planCheck = await pool
    .request()
    .input('planId', sql.Int, selectedPlanId)
    .query('SELECT plan_id FROM Plans WHERE plan_id = @planId AND is_active = 1');

  if (!planCheck.recordset.length) {
    throw new ApiError(400, 'Selected plan is not active.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await pool
    .request()
    .input('fullName', sql.NVarChar(160), full_name)
    .input('email', sql.NVarChar(255), email.toLowerCase())
    .input('phone', sql.NVarChar(40), phone)
    .input('address', sql.NVarChar(500), address)
    .input('passwordHash', sql.NVarChar(255), passwordHash)
    .input('planId', sql.Int, selectedPlanId)
    .query(`
      INSERT INTO Users (full_name, email, phone, address, password_hash, role, plan_id)
      OUTPUT inserted.user_id, inserted.full_name, inserted.email, inserted.phone, inserted.address,
             inserted.role, inserted.plan_id, inserted.total_points, inserted.status, inserted.created_at
      VALUES (@fullName, @email, @phone, @address, @passwordHash, 'user', @planId)
    `);

  const user = result.recordset[0];
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;
  const pool = await getPool();
  const result = await pool
    .request()
    .input('email', sql.NVarChar(255), email.toLowerCase())
    .query(`
      SELECT user_id, full_name, email, phone, address, password_hash, role, plan_id, total_points, status, created_at
      FROM Users
      WHERE email = @email
    `);

  const user = result.recordset[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.status === 'suspended') {
    throw new ApiError(403, 'This account has been suspended.');
  }

  res.json({ token: signToken(user), user: publicUser(user) });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

