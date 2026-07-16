import { Router } from 'express';
import multer from 'multer';
import { getUsers, createUser, updateUser, deleteUser } from '../../controllers/admin/UserController';
import { getAdminStats } from '../../controllers/admin/DashboardController';
import { 
  validateArticle, 
  rejectArticle, 
  requestRevision,
  getArticleById,
  createArticle,
  updateArticle,
  deleteArticle,
  getAdminArticles
} from '../../controllers/admin/ArticleController';
import { 
  getAdminMultimedia,
  getAdminMultimediaById,
  validateMultimedia, 
  rejectMultimedia,
  createMultimedia,
  updateMultimedia,
  deleteMultimedia
} from '../../controllers/admin/MultimediaController';
import { 
  createCategory, 
  updateCategory, 
  deleteCategory 
} from '../../controllers/admin/CategoryController';
import { 
  createJobOffer, 
  updateJobOffer, 
  deleteJobOffer, 
  toggleJobOfferStatus 
} from '../../controllers/admin/JobOfferController';
import { 
  createCompanyProfile, 
  updateCompanyProfile, 
  deleteCompanyProfile 
} from '../../controllers/admin/CompanyProfileController';
import { 
  listMedia, 
  uploadMedia, 
  deleteMedia 
} from '../../controllers/admin/MediaController';
import { authenticate, requireAdmin } from '../../middleware/auth';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// Dashboard - matching /api/v1/dashboard/stats
router.get('/dashboard/stats', authenticate, requireAdmin, getAdminStats);

// Users - matching /api/v1/users (IDs numériques uniquement)
router.get('/users', authenticate, requireAdmin, getUsers);
router.post('/users', authenticate, requireAdmin, createUser);
router.put('/users/:id(\\d+)', authenticate, requireAdmin, updateUser);
router.delete('/users/:id(\\d+)', authenticate, requireAdmin, deleteUser);

// Moderation & CRUD Articles (IDs numériques uniquement — conflit avec la route publique /articles/:slug)
router.get('/articles/admin', authenticate, requireAdmin, getAdminArticles);
router.get('/articles/:id(\\d+)', authenticate, requireAdmin, getArticleById);
router.post('/articles', authenticate, requireAdmin, createArticle);
router.put('/articles/:id(\\d+)', authenticate, requireAdmin, updateArticle);
router.delete('/articles/:id(\\d+)', authenticate, requireAdmin, deleteArticle);
router.post('/articles/:id(\\d+)/validate', authenticate, requireAdmin, validateArticle);
router.post('/articles/:id(\\d+)/reject', authenticate, requireAdmin, rejectArticle);
router.post('/articles/:id(\\d+)/request-revision', authenticate, requireAdmin, requestRevision);

// CRUD Categories (IDs numériques uniquement)
router.post('/categories', authenticate, requireAdmin, createCategory);
router.put('/categories/:id(\\d+)', authenticate, requireAdmin, updateCategory);
router.delete('/categories/:id(\\d+)', authenticate, requireAdmin, deleteCategory);

// CRUD Job Offers (IDs numériques uniquement — conflit avec la route publique /job-offers/:slug)
router.post('/job-offers', authenticate, requireAdmin, createJobOffer);
router.put('/job-offers/:id(\\d+)', authenticate, requireAdmin, updateJobOffer);
router.delete('/job-offers/:id(\\d+)', authenticate, requireAdmin, deleteJobOffer);
router.post('/job-offers/:id(\\d+)/toggle-status', authenticate, requireAdmin, toggleJobOfferStatus);

// CRUD Company Profiles (IDs numériques uniquement — conflit avec la route publique /company-profiles/:slug)
router.post('/company-profiles', authenticate, requireAdmin, createCompanyProfile);
router.put('/company-profiles/:id(\\d+)', authenticate, requireAdmin, updateCompanyProfile);
router.delete('/company-profiles/:id(\\d+)', authenticate, requireAdmin, deleteCompanyProfile);

// Moderation & CRUD Multimedia
router.get('/multimedia/admin', authenticate, requireAdmin, getAdminMultimedia);
router.get('/multimedia/admin/:id(\\d+)', authenticate, requireAdmin, getAdminMultimediaById);
router.post('/multimedia', authenticate, requireAdmin, createMultimedia);
router.put('/multimedia/:id(\\d+)', authenticate, requireAdmin, updateMultimedia);
router.delete('/multimedia/:id(\\d+)', authenticate, requireAdmin, deleteMultimedia);
router.post('/multimedia/:id(\\d+)/validate', authenticate, requireAdmin, validateMultimedia);
router.post('/multimedia/:id(\\d+)/reject', authenticate, requireAdmin, rejectMultimedia);

// Media (Storage)
router.get('/media', authenticate, requireAdmin, listMedia);
router.post('/media/upload', authenticate, requireAdmin, upload.single('file'), uploadMedia);
router.delete('/media/:filename', authenticate, requireAdmin, deleteMedia);

export default router;
