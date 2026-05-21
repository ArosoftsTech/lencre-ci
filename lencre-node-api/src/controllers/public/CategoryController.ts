import { Request, Response } from 'express';
import { supabase } from '../../supabase';

// GET /api/v1/categories — retourne un tableau directement (comme Laravel)
export const getCategories = async (req: Request, res: Response) => {
  try {
    // Fetch categories with article count
    const { data: categories, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;

    // Count articles per category
    const { data: counts, error: countError } = await supabase
      .from('articles')
      .select('category_id');

    const articleCounts: Record<number, number> = {};
    if (counts) {
      for (const row of counts) {
        articleCounts[row.category_id] = (articleCounts[row.category_id] || 0) + 1;
      }
    }

    const result = (categories || []).map((cat: any) => ({
      ...cat,
      articles_count: articleCounts[cat.id] || 0,
    }));

    res.json(result);
  } catch (error: any) {
    console.error('getCategories error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

// GET /api/v1/categories/:slug — retourne un objet directement
export const getCategoryBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.json(data);
  } catch (error: any) {
    console.error('getCategoryBySlug error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
