'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminFetch } from '@/lib/auth';

export interface PendingItem {
  id: number;
  title: string;
  type: 'article' | 'multimedia';
  author: string;
  created_at: string;
  slug: string;
}

export const REFRESH_NOTIFICATIONS_EVENT = 'lencre:refresh-notifications';

export function triggerNotificationsRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(REFRESH_NOTIFICATIONS_EVENT));
  }
}

export function useNotifications() {
  const [pendingItems, setPendingItems] = useState<PendingItem[]>([]);
  const [pendingArticlesCount, setPendingArticlesCount] = useState(0);
  const [pendingMultimediaCount, setPendingMultimediaCount] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const [articlesRes, mediaRes] = await Promise.all([
        adminFetch('/articles/admin?status=review_pending&per_page=10&sort_by=created_at&sort_dir=asc'),
        adminFetch('/multimedia/admin?status=review_pending&per_page=10'),
      ]);

      const articlesData = await articlesRes.json();
      const mediaData = await mediaRes.json();

      const articles: PendingItem[] = (articlesData.data || []).map((a: any) => ({
        id: a.id,
        title: a.title,
        type: 'article',
        author: a.author?.name || 'Inconnu',
        created_at: a.created_at,
        slug: a.slug,
      }));

      const media: PendingItem[] = (mediaData.data || []).map((m: any) => ({
        id: m.id,
        title: m.title,
        type: 'multimedia',
        author: m.author?.name || 'Inconnu',
        created_at: m.created_at,
        slug: m.slug,
      }));

      const articlesTotal =
        typeof articlesData.total === 'number' ? articlesData.total : articles.length;
      const mediaTotal =
        typeof mediaData.total === 'number' ? mediaData.total : media.length;

      const combined = [...articles, ...media].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

      setPendingItems(combined);
      setPendingArticlesCount(articlesTotal);
      setPendingMultimediaCount(mediaTotal);
      setCount(articlesTotal + mediaTotal);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();

    const handleRefresh = () => {
      fetchNotifications();
    };

    window.addEventListener(REFRESH_NOTIFICATIONS_EVENT, handleRefresh);
    const interval = setInterval(fetchNotifications, 60000);
    return () => {
      window.removeEventListener(REFRESH_NOTIFICATIONS_EVENT, handleRefresh);
      clearInterval(interval);
    };
  }, [fetchNotifications]);

  return {
    pendingItems,
    pendingArticlesCount,
    pendingMultimediaCount,
    count,
    loading,
    refresh: fetchNotifications,
  };
}
