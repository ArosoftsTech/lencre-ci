import { Router } from 'express';
import { getUsers, createUser, updateUser, deleteUser } from '../../controllers/admin/UserController';
import { getAdminStats } from '../../controllers/admin/DashboardController';
import { validateArticle, rejectArticle, requestRevision } from '../../controllers/admin/ArticleController';
import { getAdminMultimedia, validateMultimedia, rejectMultimedia } from '../../controllers/admin/MultimediaController';
import { authenticate, requireAdmin } from '../../middleware/auth';

const router = Router();

// Dashboard - matching Laravel /api/v1/dashboard/stats
router.get('/dashboard/stats', authenticate, requireAdmin, getAdminStats);

// Users - matching Laravel /api/v1/users
router.get('/users', authenticate, requireAdmin, getUsers);
router.post('/users', authenticate, requireAdmin, createUser);
router.put('/users/:id', authenticate, requireAdmin, updateUser);
router.delete('/users/:id', authenticate, requireAdmin, deleteUser);

// Moderation Articles
router.post('/articles/:id/validate', authenticate, requireAdmin, validateArticle);
router.post('/articles/:id/reject', authenticate, requireAdmin, rejectArticle);
router.post('/articles/:id/request-revision', authenticate, requireAdmin, requestRevision);

// Moderation Multimedia - matching Laravel/Frontend expectations
router.get('/multimedia/admin', authenticate, requireAdmin, getAdminMultimedia);
router.post('/multimedia/:id/validate', authenticate, requireAdmin, validateMultimedia);
router.post('/multimedia/:id/reject', authenticate, requireAdmin, rejectMultimedia);

export default router;
