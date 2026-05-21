import { Router } from 'express';
import { login, me, logout } from '../../controllers/auth/AuthController';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.post('/login', login);
router.get('/me', authenticate, me);
router.post('/me', authenticate, me); // Compatibility with some Laravel JWT setups
router.post('/logout', authenticate, logout);

export default router;
