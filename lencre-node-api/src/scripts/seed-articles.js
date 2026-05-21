const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function seedArticles() {
    console.log("🚀 Initialisation des articles de test...");

    // 1. Récupérer l'auteur
    const { data: users } = await supabase.from('users').select('id').eq('email', 'admin@lencre.ci');
    const authorId = users[0]?.id;
    
    // 2. Récupérer les catégories
    const { data: categories } = await supabase.from('categories').select('id, name');
    
    if (!authorId || !categories.length) {
        console.error("❌ Auteur ou catégories introuvables.");
        return;
    }

    const categoryMap = categories.reduce((acc, cat) => {
        acc[cat.name] = cat.id;
        return acc;
    }, {});

    const articles = [
        {
            title: "L'économie ivoirienne en pleine croissance en 2024",
            slug: "economie-ivoirienne-croissance-2024",
            excerpt: "Le FMI prévoit une croissance robuste pour la Côte d'Ivoire grâce aux réformes structurelles.",
            content: "Le contenu complet de l'article sur l'économie...",
            category_id: categoryMap['Économie'],
            featured_image: "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?q=80&w=1000&auto=format&fit=crop",
            status: "published",
            is_trending: true
        },
        {
            title: "Nouveaux talents dans le football local",
            slug: "nouveaux-talents-football-local",
            excerpt: "La détection de jeunes talents s'intensifie dans les centres de formation nationaux.",
            content: "Le contenu complet sur le sport...",
            category_id: categoryMap['Sport'],
            featured_image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=1000&auto=format&fit=crop",
            status: "published",
            is_trending: false
        },
        {
            title: "Festivals culturels à ne pas manquer ce mois-ci",
            slug: "festivals-culturels-mois-ci",
            excerpt: "Découvrez l'agenda culturel riche et varié de la Côte d'Ivoire pour les semaines à venir.",
            content: "Le contenu complet sur la culture...",
            category_id: categoryMap['Culture'],
            featured_image: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?q=80&w=1000&auto=format&fit=crop",
            status: "published",
            is_trending: true
        }
    ].map(art => ({
        ...art,
        author_id: authorId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        published_at: new Date().toISOString()
    }));

    const { data, error } = await supabase.from('articles').insert(articles).select();

    if (error) {
        console.error("❌ Erreur:", error.message);
    } else {
        console.log(`✅ ${data.length} articles de test insérés.`);
    }
}

seedArticles();
