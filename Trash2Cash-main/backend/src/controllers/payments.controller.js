import { z } from 'zod';
import { getPool, sql } from '../config/db.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const checkoutSchema = z.object({
  body: z.object({
    plan_id: z.number().int().positive(),
    cardholder_name: z.string().min(2),
    card_number: z.string().min(12),
    expiry_date: z.string().regex(/^\d{2}\/\d{2}$/),
    cvv: z.string().regex(/^\d{3,4}$/)
  })
});

function onlyDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

function isValidLuhn(cardNumber) {
  let sum = 0;
  let shouldDouble = false;
  for (let index = cardNumber.length - 1; index >= 0; index -= 1) {
    let digit = Number(cardNumber[index]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function isFutureExpiry(expiryDate) {
  const [monthString, yearString] = expiryDate.split('/');
  const month = Number(monthString);
  const year = Number(`20${yearString}`);
  if (month < 1 || month > 12) {
    return false;
  }

  const now = new Date();
  const expiry = new Date(year, month, 0, 23, 59, 59, 999);
  return expiry >= now;
}

function paymentFailureMessage(cardNumber, expiryDate, cvv) {
  if (cardNumber.length < 13 || cardNumber.length > 19 || !isValidLuhn(cardNumber)) {
    return 'Card number is invalid.';
  }
  if (!isFutureExpiry(expiryDate)) {
    return 'Card expiry date is invalid or expired.';
  }
  if (!/^\d{3,4}$/.test(cvv)) {
    return 'CVV must be 3 or 4 digits.';
  }
  return '';
}

export const checkout = asyncHandler(async (req, res) => {
  const { plan_id, cardholder_name, card_number, expiry_date, cvv } = req.validated.body;
  const normalizedCard = onlyDigits(card_number);
  const cardLast4 = normalizedCard.slice(-4);
  const pool = await getPool();

  const planResult = await pool
    .request()
    .input('planId', sql.Int, plan_id)
    .query(`
      SELECT plan_id, name, monthly_bag_limit, max_weight_per_bag, price, bonus_percentage, benefits, is_active
      FROM Plans
      WHERE plan_id = @planId
    `);

  const plan = planResult.recordset[0];
  if (!plan || !plan.is_active) {
    throw new ApiError(404, 'Selected plan is not available.');
  }

  const failureReason = paymentFailureMessage(normalizedCard, expiry_date, cvv);
  if (failureReason) {
    const failedRef = `T2C-FAIL-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    await pool
      .request()
      .input('userId', sql.Int, req.user.user_id)
      .input('planId', sql.Int, plan.plan_id)
      .input('amount', sql.Decimal(10, 2), plan.price)
      .input('currency', sql.NVarChar(10), 'EGP')
      .input('paymentMethod', sql.NVarChar(40), 'card')
      .input('cardLast4', sql.NVarChar(4), cardLast4 || null)
      .input('cardholderName', sql.NVarChar(160), cardholder_name)
      .input('status', sql.NVarChar(40), 'failed')
      .input('transactionReference', sql.NVarChar(120), failedRef)
      .query(`
        INSERT INTO Payments (user_id, plan_id, amount, currency, payment_method, card_last4, cardholder_name, status, transaction_reference)
        VALUES (@userId, @planId, @amount, @currency, @paymentMethod, @cardLast4, @cardholderName, @status, @transactionReference)
      `);

    throw new ApiError(400, failureReason);
  }

  const transactionReference = `T2C-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const paymentResult = await new sql.Request(transaction)
      .input('userId', sql.Int, req.user.user_id)
      .input('planId', sql.Int, plan.plan_id)
      .input('amount', sql.Decimal(10, 2), plan.price)
      .input('currency', sql.NVarChar(10), 'EGP')
      .input('paymentMethod', sql.NVarChar(40), 'card')
      .input('cardLast4', sql.NVarChar(4), cardLast4)
      .input('cardholderName', sql.NVarChar(160), cardholder_name)
      .input('status', sql.NVarChar(40), 'completed')
      .input('transactionReference', sql.NVarChar(120), transactionReference)
      .query(`
        INSERT INTO Payments (user_id, plan_id, amount, currency, payment_method, card_last4, cardholder_name, status, transaction_reference)
        OUTPUT inserted.*
        VALUES (@userId, @planId, @amount, @currency, @paymentMethod, @cardLast4, @cardholderName, @status, @transactionReference)
      `);

    const payment = paymentResult.recordset[0];

    await new sql.Request(transaction)
      .input('userId', sql.Int, req.user.user_id)
      .query(`
        UPDATE Subscriptions
        SET status = 'inactive', ended_at = SYSUTCDATETIME()
        WHERE user_id = @userId AND status = 'active'
      `);

    const subscriptionResult = await new sql.Request(transaction)
      .input('userId', sql.Int, req.user.user_id)
      .input('planId', sql.Int, plan.plan_id)
      .input('paymentId', sql.Int, payment.payment_id)
      .input('status', sql.NVarChar(40), 'active')
      .query(`
        INSERT INTO Subscriptions (user_id, plan_id, payment_id, status, started_at)
        OUTPUT inserted.*
        VALUES (@userId, @planId, @paymentId, @status, SYSUTCDATETIME())
      `);

    await new sql.Request(transaction)
      .input('userId', sql.Int, req.user.user_id)
      .input('planId', sql.Int, plan.plan_id)
      .query(`
        UPDATE Users
        SET plan_id = @planId
        WHERE user_id = @userId
      `);

    await new sql.Request(transaction)
      .input('userId', sql.Int, req.user.user_id)
      .input('title', sql.NVarChar(160), 'Plan activated')
      .input('message', sql.NVarChar(sql.MAX), `${plan.name} is now active on your account.`)
      .input('type', sql.NVarChar(40), 'subscription')
      .query(`
        INSERT INTO Notifications (user_id, title, message, type)
        VALUES (@userId, @title, @message, @type)
      `);

    await transaction.commit();

    res.status(201).json({
      message: 'Payment successful.',
      payment: paymentResult.recordset[0],
      subscription: subscriptionResult.recordset[0],
      plan
    });
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
});
