const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function seedMultimedia() {
    console.log("🚀 Initialisation du multimédia...");

    const { data: users } = await supabase.from('users').select('id').eq('email', 'admin@lencre.ci');
    const authorId = users[0]?.id;

    if (!authorId) return;

    const media = [
        {
            title: "Reportage: Le port d'Abidjan",
            slug: "reportage-port-abidjan",
            type: "video",
            description: "Immersion dans l'un des plus grands ports d'Afrique de l'Ouest.",
            external_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            embed_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
            thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/0.jpg",
            status: "published"
        },
        {
            title: "Interview exclusive: Ministre de l'Économie",
            slug: "interview-ministre-economie",
            type: "video",
            description: "Propos recueillis lors du dernier forum économique.",
            external_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            embed_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
            thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/0.jpg",
            status: "published"
        }
    ].map(m => ({
        ...m,
        author_id: authorId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    }));

    const { data, error } = await supabase.from('multimedia').insert(media).select();

    if (error) {
        console.error("❌ Erreur:", error.message);
    } else {
        console.log(`✅ ${data.length} médias insérés.`);
    }
}

seedMultimedia();
