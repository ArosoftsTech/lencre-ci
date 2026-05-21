import { Router } from 'express';
import { getMultimedia, getMultimediaBySlug } from '../../controllers/public/MultimediaController';

const router = Router();

router.get('/', getMultimedia);
router.get('/:slug', getMultimediaBySlug);

export default router;
