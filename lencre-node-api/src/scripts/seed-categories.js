const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function seedCategories() {
    const categories = [
        { name: 'Actualités', slug: 'actualites' },
        { name: 'Économie', slug: 'economie' },
        { name: 'Politique', slug: 'politique' },
        { name: 'Sport', slug: 'sport' },
        { name: 'Culture', slug: 'culture' }
    ].map(cat => ({
        ...cat,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    }));

    console.log("🚀 Insertion des catégories (minimales)...");
    const { data, error } = await supabase.from('categories').insert(categories).select();

    if (error) {
        console.error("❌ Erreur:", error.message);
    } else {
        console.log(`✅ ${data.length} catégories insérées.`);
    }
}

seedCategories();
