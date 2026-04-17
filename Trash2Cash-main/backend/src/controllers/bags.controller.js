import { z } from 'zod';
import { getPool, sql } from '../config/db.js';
import { calculateBagQuote } from '../services/points.service.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const bagSchema = z.object({
  body: z.object({
    items: z.array(
      z.object({
        category_id: z.number().int().positive(),
        weight: z.number().positive()
      })
    ).min(1)
  })
});

export const quoteBag = asyncHandler(async (req, res) => {
  const quote = await calculateBagQuote({
    userId: req.user.user_id,
    planId: req.user.plan_id,
    items: req.validated.body.items
  });
  res.json({ quote });
});

export const createBag = asyncHandler(async (req, res) => {
  const quote = await calculateBagQuote({
    userId: req.user.user_id,
    planId: req.user.plan_id,
    items: req.validated.body.items
  });

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const bagResult = await new sql.Request(transaction)
      .input('userId', sql.Int, req.user.user_id)
      .input('totalWeight', sql.Decimal(10, 2), quote.total_weight)
      .input('totalPoints', sql.Int, quote.total_points)
      .query(`
        INSERT INTO Bags (user_id, total_weight, total_points, status)
        OUTPUT inserted.*
        VALUES (@userId, @totalWeight, @totalPoints, 'submitted')
      `);

    const bag = bagResult.recordset[0];

    for (const item of quote.items) {
      await new sql.Request(transaction)
        .input('bagId', sql.Int, bag.bag_id)
        .input('categoryId', sql.Int, item.category_id)
        .input('weight', sql.Decimal(10, 2), item.weight)
        .input('earnedPoints', sql.Int, item.earned_points)
        .query(`
          INSERT INTO Bag_Items (bag_id, category_id, weight, earned_points)
          VALUES (@bagId, @categoryId, @weight, @earnedPoints)
        `);
    }

    await new sql.Request(transaction)
      .input('userId', sql.Int, req.user.user_id)
      .input('points', sql.Int, quote.total_points)
      .input('reason', sql.NVarChar(255), 'Bag submitted')
      .query(`
        INSERT INTO Rewards_History (user_id, points, reason)
        VALUES (@userId, @points, @reason);

        UPDATE Users
        SET total_points = total_points + @points
        WHERE user_id = @userId;
      `);

    await new sql.Request(transaction)
      .input('userId', sql.Int, req.user.user_id)
      .input('title', sql.NVarChar(160), 'Bag received')
      .input('message', sql.NVarChar(sql.MAX), `You earned ${quote.total_points} points for recycling ${quote.total_weight} kg.`)
      .input('type', sql.NVarChar(40), 'reward')
      .query(`
        INSERT INTO Notifications (user_id, title, message, type)
        VALUES (@userId, @title, @message, @type)
      `);

    await transaction.commit();
    res.status(201).json({ bag, quote });
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
});

export const listMyBags = asyncHandler(async (req, res) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('userId', sql.Int, req.user.user_id)
    .query(`
      SELECT b.bag_id, b.total_weight, b.total_points, b.status, b.created_at,
             (
               SELECT c.category_id, c.name, bi.weight, bi.earned_points
               FROM Bag_Items bi
               JOIN Categories c ON c.category_id = bi.category_id
               WHERE bi.bag_id = b.bag_id
               FOR JSON PATH
             ) AS items_json
      FROM Bags b
      WHERE b.user_id = @userId
      ORDER BY b.created_at DESC
    `);

  const bags = result.recordset.map((bag) => ({
    ...bag,
    items: bag.items_json ? JSON.parse(bag.items_json) : [],
    items_json: undefined
  }));

  res.json({ bags });
});

export const getBag = asyncHandler(async (req, res) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('bagId', sql.Int, Number(req.params.bagId))
    .input('userId', sql.Int, req.user.user_id)
    .input('isAdmin', sql.Bit, req.user.role === 'admin')
    .query(`
      SELECT *
      FROM Bags
      WHERE bag_id = @bagId AND (user_id = @userId OR @isAdmin = 1)
    `);

  if (!result.recordset.length) {
    throw new ApiError(404, 'Bag not found.');
  }

  res.json({ bag: result.recordset[0] });
});

