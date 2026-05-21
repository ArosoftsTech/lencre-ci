const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function resetAdmin() {
    const email = 'admin@lencre.ci';
    const password = '123'; // Encore plus simple pour tester
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log(`🚀 Mise à jour de l'utilisateur ${email} avec le mot de passe "123"...`);

    const { data, error } = await supabase
        .from('users')
        .update({ password: hashedPassword })
        .eq('email', email)
        .select();

    if (error) {
        console.error('❌ Erreur:', error.message);
    } else {
        console.log('✅ Mot de passe mis à jour !');
        console.log(`Email: ${email}`);
        console.log(`Password: ${password}`);
    }
}

resetAdmin();
