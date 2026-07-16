'use client';

import { useParams } from 'next/navigation';
import ArticleForm from '@/components/shared/ArticleForm';
import { redactionFetch } from '@/lib/redactionAuth';

export default function RedactionEditArticlePage() {
  const params = useParams();
  const articleId = parseInt(params.id as string);

  return (
    <div>
      <div className="cms-header">
        <h1>Brouillon d'article</h1>
      </div>
      <ArticleForm
        articleId={articleId}
        mode="redaction"
        fetchFn={(endpoint, options) => redactionFetch(`/redaction${endpoint}`, options)}
        redirectPath="/redaction/articles"
      />
    </div>
  );
}
