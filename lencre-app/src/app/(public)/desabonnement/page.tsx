import Link from 'next/link';
import { unsubscribeFromNewsletter } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: "Désinscription — L'Encre",
};

export default async function DesabonnementPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const token = typeof searchParams.token === 'string' ? searchParams.token.trim() : '';

  const result = token
    ? await unsubscribeFromNewsletter(token)
    : { ok: false, message: 'Lien de désinscription invalide ou incomplet.' };

  return (
    <div className="container" style={{ maxWidth: '640px', margin: '4rem auto', padding: '0 1rem' }}>
      <div
        style={{
          background: '#ffffff',
          borderRadius: '12px',
          padding: '2.5rem 2rem',
          textAlign: 'center',
          border: '1px solid #e5e7eb',
          boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
          {result.ok ? '✅' : '⚠️'}
        </div>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.75rem', color: 'var(--bleu-nuit)' }}>
          {result.ok ? 'Désinscription confirmée' : 'Désinscription impossible'}
        </h1>
        <p style={{ color: '#4b5563', marginBottom: '1.75rem', lineHeight: 1.6 }}>
          {result.message}
        </p>
        <Link href="/" className="btn btn-primary">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
