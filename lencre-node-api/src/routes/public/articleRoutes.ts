import { Router } from 'express';
import { getArticles, getArticleBySlug, getTrendingArticles, incrementShare } from '../../controllers/public/ArticleController';

const router = Router();

router.get('/trending', getTrendingArticles);
router.get('/', getArticles);
router.get('/:slug', getArticleBySlug);
router.post('/:id/share', incrementShare);

export default router;
