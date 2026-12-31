import axios from 'axios';

/**
 * Webhook de revalidation ISR
 *
 * Appelle l'endpoint /api/revalidate de Next.js pour purger le cache
 * quand du contenu est créé, modifié ou supprimé.
 *
 * Tags disponibles :
 * - 'articles' : toutes les pages listant des articles
 * - 'job-offers' : pages listant des offres d'emploi
 * - 'company-profiles' : pages de profils d'entreprises
 * - 'multimedia' : pages multimédia
 * - 'categories' : pages de catégories
 * - 'trending' : articles tendances (sidebar)
 *
 * Usage :
 *   await triggerRevalidation({ tags: ['articles'] });
 *   await triggerRevalidation({ tags: ['articles'], paths: ['/', '/mon-griot'] });
 */
export async function triggerRevalidation(options: {
  tags?: string[];
  paths?: string[];
}): Promise<void> {
  const revalidationUrl = (
    process.env.FRONTEND_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3005'
  ).replace(/\/$/, '');
  const revalidationSecret = process.env.REVALIDATION_SECRET;

  // Ne rien faire en développement local si l'app Next.js n'est pas en cours d'exécution
  if (process.env.NODE_ENV === 'development') {
    console.log('[Revalidation] Skipped in development mode');
    return;
  }

  if (!revalidationSecret) {
    console.warn('[Revalidation] REVALIDATION_SECRET non configuré, revalidation ignorée.');
    return;
  }

  try {
    await axios.post(
      `${revalidationUrl}/api/revalidate`,
      {
        tags: options.tags || [],
        paths: options.paths || [],
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-revalidation-token': revalidationSecret,
        },
        timeout: 5000,
      }
    );
    console.log('[Revalidation] Success:', options.tags?.join(', '));
  } catch (error: any) {
    // Ne pas bloquer la réponse en cas d'échec du webhook
    console.warn('[Revalidation] Failed:', error.message);
  }
}
