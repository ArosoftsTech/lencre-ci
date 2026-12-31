import { revalidateTag, revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Endpoint de revalidation on-demand pour l'ISR
 *
 * Appelé par le backend (webhook) quand du contenu est créé/modifié/supprimé.
 *
 * Sécurité : nécessite un token secret partagé (REVALIDATION_SECRET).
 *
 * Usage depuis le backend :
 *   POST /api/revalidate
 *   Body: { "tags": ["articles", "job-offers"], "paths": ["/", "/etude-emploi"] }
 *   Header: x-revalidation-token: <token>
 */
export async function POST(request: NextRequest) {
  try {
    // Vérifier le token secret
    const token = request.headers.get('x-revalidation-token');
    const expectedToken = process.env.REVALIDATION_SECRET;

    if (!expectedToken) {
      return NextResponse.json(
        { error: 'REVALIDATION_SECRET non configuré.' },
        { status: 500 }
      );
    }

    if (token !== expectedToken) {
      return NextResponse.json(
        { error: 'Token de revalidation invalide.' },
        { status: 401 }
      );
    }

    const body = await request.json() as {
      tags?: string[];
      paths?: string[];
    };

    const tags = body.tags || [];
    const paths = body.paths || [];

    // Revalider les tags (plus efficace)
    if (tags.length > 0) {
      for (const tag of tags) {
        revalidateTag(tag);
      }
    }

    // Revalider les chemins spécifiques
    if (paths.length > 0) {
      for (const path of paths) {
        revalidatePath(path);
      }
    }

    // Revalider les pages principales par défaut si aucun tag n'est spécifié
    if (tags.length === 0 && paths.length === 0) {
      revalidatePath('/');
      revalidatePath('/mon-griot');
      revalidatePath('/etude-emploi');
      revalidatePath('/video-audio');
    }

    return NextResponse.json({
      revalidated: true,
      tags,
      paths,
      now: Date.now(),
    });
  } catch (error: any) {
    console.error('Revalidation error:', error);
    return NextResponse.json(
      { error: 'Erreur de revalidation', message: error.message },
      { status: 500 }
    );
  }
}
