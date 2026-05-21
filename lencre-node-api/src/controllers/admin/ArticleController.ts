import { Request, Response } from 'express';
import { supabase } from '../../supabase';

export const validateArticle = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { data, error } = await (supabase
      .from('articles')
      .update({ 
        status: 'published', 
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select()
      .single() as any);

    if (error) throw error;

    // Log moderation action
    await supabase.from('article_reviews').insert({
        article_id: parseInt(id),
        reviewer_id: (req as any).user.id,
        action: 'validate',
        created_at: new Date().toISOString()
    });

    res.json({ message: 'Article validé et publié', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const rejectArticle = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { motif } = req.body;
    
    const { data, error } = await (supabase
      .from('articles')
      .update({ 
        status: 'rejected',
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select()
      .single() as any);

    if (error) throw error;

    await supabase.from('article_reviews').insert({
        article_id: parseInt(id),
        reviewer_id: (req as any).user.id,
        action: 'reject',
        motif,
        created_at: new Date().toISOString()
    });

    res.json({ message: 'Article rejeté', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const requestRevision = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { motif } = req.body;

    const { data, error } = await (supabase
      .from('articles')
      .update({ 
        status: 'edit_requested',
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select()
      .single() as any);

    if (error) throw error;

    await supabase.from('article_reviews').insert({
        article_id: parseInt(id),
        reviewer_id: (req as any).user.id,
        action: 'request_revision',
        motif,
        created_at: new Date().toISOString()
    });

    res.json({ message: 'Demande de correction envoyée', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
