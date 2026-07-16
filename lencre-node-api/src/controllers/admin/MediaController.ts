import { Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';

const BUCKET_NAME = 'media';
const FOLDER_PATH = 'uploads';

export const listMedia = async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .list(FOLDER_PATH, {
        limit: 100,
        offset: 0,
        sortBy: { column: 'name', order: 'desc' },
      });

    if (error) {
      if (error.message.includes('not found')) return res.json([]);
      throw error;
    }

    const files = (data || []).map(file => {
      const { data: { publicUrl } } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(`${FOLDER_PATH}/${file.name}`);

      return {
        filename: file.name,
        url: publicUrl,
        size: file.metadata?.size || 0,
        created_at: file.created_at
      };
    });

    res.json(files);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const uploadMedia = async (req: AuthRequest, res: Response) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Normalisation du nom de fichier : suppression des accents, remplacement des
    // caractères spéciaux par des underscores pour éviter les rejets en production.
    const sanitizedName = file.originalname
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')   // supprimer les accents
      .replace(/[^a-zA-Z0-9._-]/g, '_')  // remplacer les caractères spéciaux
      .replace(/_+/g, '_')               // réduire les underscores consécutifs
      .replace(/^_|_$/g, '');            // nettoyer les extrémités
    const filename = `${Date.now()}_${sanitizedName}`;
    const filePath = `${FOLDER_PATH}/${filename}`;

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false
      });

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    res.status(201).json({
      url: publicUrl,
      filename: filename,
      size: file.size,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteMedia = async (req: AuthRequest, res: Response) => {
  try {
    const filename = req.params.filename as string;
    const filePath = `${FOLDER_PATH}/${filename}`;

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([filePath]);

    if (error) throw error;

    res.json({ message: 'Fichier supprimé' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
