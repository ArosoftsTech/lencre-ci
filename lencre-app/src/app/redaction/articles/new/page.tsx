'use client';

import ArticleForm from '@/components/shared/ArticleForm';
import { redactionFetch } from '@/lib/redactionAuth';

export default function RedactionNewArticlePage() {
  return (
    <div>
      <div className="cms-header">
        <h1>Rédiger un nouvel article</h1>
      </div>
      <ArticleForm
        mode="redaction"
        fetchFn={(endpoint, options) => redactionFetch(`/redaction${endpoint}`, options)}
        redirectPath="/redaction/articles"
      />
    </div>
  );
}
