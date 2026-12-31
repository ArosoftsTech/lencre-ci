import { Router } from 'express';
import {
  getArticles,
  getArticleBySlug,
  getTrendingArticles,
  getEssentielArticles,
  incrementShare,
} from '../../controllers/public/ArticleController';

const router = Router();

router.get('/trending', getTrendingArticles);
router.get('/essentiel', getEssentielArticles);
router.get('/', getArticles);
router.get('/:slug', getArticleBySlug);
router.post('/:id/share', incrementShare);

export default router;
