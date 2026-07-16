import { Request, Response } from 'express';
import { supabase } from '../../supabase';
import slugify from 'slugify';
import { triggerRevalidation } from '../../utils/revalidation';

export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name, color_code } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Le nom de la catégorie est requis' });
    }

    const slug = slugify(name, { lower: true });

    const { data, error } = await supabase
      .from('categories')
      .insert([
        {
          name,
          slug,
          color_code: color_code || '#1D3557',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ])
      .select()
      .single();

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['categories', 'articles'] });

    res.status(201).json(data);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, color_code } = req.body;

    const updates: any = {
      updated_at: new Date().toISOString()
    };

    if (name) {
      updates.name = name;
      updates.slug = slugify(name, { lower: true });
    }

    if (color_code) {
      updates.color_code = color_code;
    }

    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', parseInt(id))
      .select()
      .single();

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['categories', 'articles'] });

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', parseInt(id));

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['categories', 'articles'] });

    res.json({ message: 'Catégorie supprimée' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
