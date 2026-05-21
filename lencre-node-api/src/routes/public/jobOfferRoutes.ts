import { Router } from 'express';
import { getJobOffers, getJobOfferStats, getJobOfferBySlug } from '../../controllers/public/JobOfferController';

const router = Router();

router.get('/stats', getJobOfferStats);
router.get('/', getJobOffers);
router.get('/:slug', getJobOfferBySlug);

export default router;
