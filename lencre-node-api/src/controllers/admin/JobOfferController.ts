import { Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';
import slugify from 'slugify';
import { triggerRevalidation } from '../../utils/revalidation';

export const createJobOffer = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const {
      title,
      company_name,
      company_logo,
      description,
      sector,
      education_level,
      type,
      location,
      featured_image,
      is_featured,
      deadline_at,
      external_link,
      status
    } = req.body;

    if (!title || !company_name) {
      return res.status(400).json({ message: 'Le titre et le nom de l\'entreprise sont requis.' });
    }

    const randomSuffix = Math.random().toString(36).substring(2, 7);
    const slug = slugify(title, { lower: true }) + '-' + randomSuffix;

    const offerStatus = status || 'draft';
    const publishedAt = offerStatus === 'published' ? new Date().toISOString() : null;

    const { data, error } = await supabase
      .from('job_offers')
      .insert([
        {
          title,
          slug,
          company_name,
          company_logo,
          description,
          sector,
          education_level,
          type: type || 'emploi',
          location: location || 'Abidjan',
          featured_image,
          is_featured: !!is_featured,
          deadline_at: deadline_at || null,
          external_link,
          status: offerStatus,
          author_id: user.id,
          published_at: publishedAt,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      ])
      .select('*, author:users(id, name, email)')
      .single();

    if (error) throw error;

    // Revalidation ISR
    if (data?.status === 'published') {
      triggerRevalidation({ tags: ['job-offers'], paths: ['/', '/etude-emploi'] });
    }

    res.status(201).json(data);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateJobOffer = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    updates.updated_at = new Date().toISOString();
    
    if (updates.title) {
      const randomSuffix = Math.random().toString(36).substring(2, 7);
      updates.slug = slugify(updates.title, { lower: true }) + '-' + randomSuffix;
    }

    if (updates.status === 'published') {
      // If setting to published, make sure published_at is set if not already
      const { data: existing } = await supabase
        .from('job_offers')
        .select('published_at')
        .eq('id', parseInt(id))
        .single();
      
      if (existing && !existing.published_at) {
        updates.published_at = new Date().toISOString();
      }
    }

    const { data, error } = await supabase
      .from('job_offers')
      .update(updates)
      .eq('id', parseInt(id))
      .select('*, author:users(id, name, email)')
      .single();

    if (error) throw error;

    // Revalidation ISR
    if (data?.status === 'published') {
      triggerRevalidation({ tags: ['job-offers'], paths: ['/', '/etude-emploi'] });
    }

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteJobOffer = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('job_offers')
      .delete()
      .eq('id', parseInt(id));

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['job-offers'], paths: ['/', '/etude-emploi'] });

    res.json({ message: 'Offre d\'emploi supprimée' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const toggleJobOfferStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const { data: offer, error: fetchError } = await supabase
      .from('job_offers')
      .select('status, published_at')
      .eq('id', parseInt(id))
      .single();

    if (fetchError || !offer) {
      return res.status(404).json({ message: 'Offre d\'emploi introuvable' });
    }

    const newStatus = offer.status === 'published' ? 'archived' : 'published';
    const publishedAt = newStatus === 'published' ? (offer.published_at || new Date().toISOString()) : offer.published_at;

    const { data: updatedOffer, error: updateError } = await supabase
      .from('job_offers')
      .update({
        status: newStatus,
        published_at: publishedAt,
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select('*, author:users(id, name, email)')
      .single();

    if (updateError) throw updateError;

    // Revalidation ISR
    triggerRevalidation({ tags: ['job-offers'], paths: ['/', '/etude-emploi'] });

    res.json({ message: 'Statut mis à jour', offer: updatedOffer });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
