const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function createAdmin() {
    const email = 'admin@lencre.ci';
    const password = 'password123';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log(`🚀 Création de l'utilisateur ${email}...`);

    const { data, error } = await supabase
        .from('users')
        .insert([
            {
                name: 'Administrateur',
                email: email,
                password: hashedPassword,
                role: 'super-admin',
                status: 'active',
                storage_quota_mb: 500,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }
        ])
        .select();

    if (error) {
        console.error('❌ Erreur lors de la création:', error.message);
    } else {
        console.log('✅ Administrateur créé avec succès !');
        console.log('--- Identifiants ---');
        console.log(`Email: ${email}`);
        console.log(`Password: ${password}`);
    }
}

createAdmin();
