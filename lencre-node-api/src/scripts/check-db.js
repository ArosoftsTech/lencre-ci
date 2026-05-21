const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDatabase() {
    console.log("--- Statut de la base de données Supabase ---");
    
    const tables = ['users', 'articles', 'categories', 'job_offers', 'multimedia', 'company_profiles'];
    
    for (const table of tables) {
        const { count, error } = await supabase
            .from(table)
            .select('*', { count: 'exact', head: true });
            
        if (error) {
            console.log(`❌ ${table}: Erreur (${error.message})`);
        } else {
            console.log(`✅ ${table}: ${count} enregistrements`);
        }
    }
}

checkDatabase();
