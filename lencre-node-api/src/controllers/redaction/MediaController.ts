import { Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';

const BUCKET_NAME = 'media';

export const listMedia = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const folderPath = `redacteurs/user_${user.id}`;

    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .list(folderPath, {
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
            .getPublicUrl(`${folderPath}/${file.name}`);
            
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
    const user = req.user;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const sizeMb = file.size / 1048576;
    if ((user.storage_used_mb || 0) + sizeMb > (user.storage_quota_mb || 100)) {
      return res.status(403).json({ error: 'Quota de stockage dépassé' });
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
    const filePath = `redacteurs/user_${user.id}/${filename}`;

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false
      });

    if (error) throw error;

    // Update quota in users table
    const newUsed = Math.ceil((user.storage_used_mb || 0) + sizeMb);
    await supabase
      .from('users')
      .update({ storage_used_mb: newUsed })
      .eq('id', user.id);

    const { data: { publicUrl } } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    // Log activity
    try {
        await supabase.from('activity_logs').insert([
          {
            user_id: user.id,
            action: 'media_uploaded',
            subject_type: 'media',
            subject_id: 0,
            created_at: new Date().toISOString(),
          }
        ]);
    } catch (e) { console.warn('Activity log failed', e); }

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
    const user = req.user;
    const filename = req.params.filename as string;
    const filePath = `redacteurs/user_${user.id}/${filename}`;

    // Get file info first to update quota
    const { data: files } = await supabase.storage.from(BUCKET_NAME).list(`redacteurs/user_${user.id}`, {
        search: filename
    });
    
    const fileInfo = files?.find(f => f.name === filename);
    const sizeMb = fileInfo ? (fileInfo.metadata?.size || 0) / 1048576 : 0;

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([filePath]);

    if (error) throw error;

    // Update quota
    let newUsed = (user.storage_used_mb || 0) - sizeMb;
    if (newUsed < 0) newUsed = 0;
    
    await supabase
      .from('users')
      .update({ storage_used_mb: Math.ceil(newUsed) })
      .eq('id', user.id);

    // Log activity
    try {
        await supabase.from('activity_logs').insert([
          {
            user_id: user.id,
            action: 'media_deleted',
            subject_type: 'media',
            subject_id: 0,
            created_at: new Date().toISOString(),
          }
        ]);
    } catch (e) { console.warn('Activity log failed', e); }

    res.json({ message: 'Fichier supprimé' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
