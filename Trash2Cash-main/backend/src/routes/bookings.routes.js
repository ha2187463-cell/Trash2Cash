import { Router } from 'express';
import { adminBookingSchema, bookingSchema, createBooking, listMyBookings, listServiceAreas, trackBooking, updateBooking } from '../controllers/bookings.controller.js';
import { authenticate, authorizeRoles, optionalAuthenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/areas', optionalAuthenticate, listServiceAreas);
router.use(authenticate);
router.get('/', listMyBookings);
router.post('/', validate(bookingSchema), createBooking);
router.get('/track/:bookingId', trackBooking);
router.put('/:bookingId', authorizeRoles('admin'), validate(adminBookingSchema), updateBooking);

export default router;
