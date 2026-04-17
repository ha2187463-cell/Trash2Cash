import { Router } from 'express';
import { listMyRedemptions, listPartners, redeemOffer } from '../controllers/partners.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', listPartners);
router.get('/redemptions', listMyRedemptions);
router.post('/offers/:offerId/redeem', redeemOffer);

export default router;
