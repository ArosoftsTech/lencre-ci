import { Router } from 'express';
import { login, me, logout } from '../../controllers/auth/AuthController';
import { authenticate } from '../../middleware/auth';

const router = Router();

// v1/redaction/auth/...
router.post('/login', login);
router.get('/me', authenticate, me);
router.post('/me', authenticate, me);
router.post('/logout', authenticate, logout);

export default router;
