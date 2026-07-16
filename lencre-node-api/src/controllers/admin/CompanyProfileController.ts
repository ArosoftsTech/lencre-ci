import { Request, Response } from 'express';
import { supabase } from '../../supabase';
import slugify from 'slugify';
import { triggerRevalidation } from '../../utils/revalidation';

export const createCompanyProfile = async (req: Request, res: Response) => {
  try {
    const { name, logo, description, website, sector, is_featured, sort_order } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Le nom de l\'entreprise est requis.' });
    }

    const randomSuffix = Math.random().toString(36).substring(2, 7);
    const slug = slugify(name, { lower: true }) + '-' + randomSuffix;

    const { data, error } = await supabase
      .from('company_profiles')
      .insert([
        {
          name,
          slug,
          logo,
          description,
          website,
          sector,
          is_featured: is_featured !== undefined ? !!is_featured : true,
          sort_order: sort_order || 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      ])
      .select()
      .single();

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['company-profiles'], paths: ['/', '/etude-emploi'] });

    res.status(201).json(data);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateCompanyProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    updates.updated_at = new Date().toISOString();

    if (updates.name) {
      const randomSuffix = Math.random().toString(36).substring(2, 7);
      updates.slug = slugify(updates.name, { lower: true }) + '-' + randomSuffix;
    }

    const { data, error } = await supabase
      .from('company_profiles')
      .update(updates)
      .eq('id', parseInt(id))
      .select()
      .single();

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['company-profiles'], paths: ['/', '/etude-emploi'] });

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteCompanyProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('company_profiles')
      .delete()
      .eq('id', parseInt(id));

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['company-profiles'], paths: ['/', '/etude-emploi'] });

    res.json({ message: 'Profil d\'entreprise supprimé' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
