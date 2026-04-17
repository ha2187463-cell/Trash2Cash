import { Router } from 'express';
import { dashboard, leaderboard, profileDetails, profileSchema, rewards, updateProfile } from '../controllers/users.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate);
router.get('/dashboard', dashboard);
router.get('/leaderboard', leaderboard);
router.get('/profile', profileDetails);
router.get('/rewards', rewards);
router.put('/profile', validate(profileSchema), updateProfile);

export default router;
