import { Router } from 'express';
import { getCompanyProfiles, getCompanyProfileBySlug } from '../../controllers/public/CompanyProfileController';

const router = Router();

router.get('/', getCompanyProfiles);
router.get('/:slug', getCompanyProfileBySlug);

export default router;
