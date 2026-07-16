import { Router } from 'express';
import { generateSummary, generateSEO } from '../../controllers/redaction/AIController';
import { authenticate, requireRedaction } from '../../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(requireRedaction);

router.post('/generate-summary', generateSummary);
router.post('/generate-seo', generateSEO);

export default router;
