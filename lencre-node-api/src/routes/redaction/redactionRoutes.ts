import { Router } from 'express';
import multer from 'multer';
import { getMyArticles, createArticle, updateArticle, getArticleById, submitArticle } from '../../controllers/redaction/ArticleController';
import { listMedia, uploadMedia, deleteMedia } from '../../controllers/redaction/MediaController';
import { getRedactionStats, getProfile, updateProfile } from '../../controllers/redaction/ProfileController';
import { getMyMultimedia, getMultimediaById, updateMultimedia, createMultimedia, deleteMultimedia, submitMultimedia } from '../../controllers/redaction/MultimediaController';
import { authenticate, requireRedaction } from '../../middleware/auth';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticate);
router.use(requireRedaction);

// Dashboard & Profile
router.get('/dashboard-stats', getRedactionStats);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

// Articles
router.get('/articles', getMyArticles);
router.get('/articles/:id', getArticleById);
router.post('/articles', createArticle);
router.put('/articles/:id', updateArticle);
router.post('/articles/:id/submit', submitArticle);

// Multimedia
router.get('/multimedia', getMyMultimedia);
router.get('/multimedia/:id', getMultimediaById);
router.post('/multimedia', createMultimedia);
router.put('/multimedia/:id', updateMultimedia);
router.delete('/multimedia/:id', deleteMultimedia);
router.post('/multimedia/:id/submit', submitMultimedia);

// Media (Storage)
router.get('/media', listMedia);
router.post('/media/upload', upload.single('file'), uploadMedia);
router.delete('/media/:filename', deleteMedia);

export default router;
