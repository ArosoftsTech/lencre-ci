const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkSchema() {
    const { data, error } = await supabase.from('categories').select('*').limit(1);
    if (error) {
        console.log("Erreur:", error.message);
    } else {
        console.log("Colonnes disponibles dans 'categories':", Object.keys(data[0] || {}));
    }
}

checkSchema();
