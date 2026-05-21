const axios = require('axios');

async function testFullChain() {
    const API_URL = 'http://localhost:4000/api/v1';
    
    console.log("--- 1. Test du Login Admin ---");
    try {
        const loginRes = await axios.post(`${API_URL}/auth/login`, {
            email: 'admin@lencre.ci',
            password: 'password123'
        });
        
        const token = loginRes.data.access_token;
        console.log("✅ Authentification réussie !");
        console.log("Token reçu:", token.substring(0, 20) + "...");

        console.log("\n--- 2. Test Récupération Profil (Route Protégée) ---");
        const profileRes = await axios.get(`${API_URL}/redaction/profile`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log("✅ Profil récupéré:", profileRes.data.name, "(Rôle:", profileRes.data.role, ")");

        console.log("\n--- 3. Test Récupération Articles (Route Publique) ---");
        const articlesRes = await axios.get(`${API_URL}/articles`);
        console.log("✅ Articles publics:", articlesRes.data.data.length, "trouvés.");
        console.log("Premier titre:", articlesRes.data.data[0].title);

        console.log("\n--- 4. Test Dashboard Admin ---");
        const dashRes = await axios.get(`${API_URL}/admin/dashboard/stats`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log("✅ Stats Dashboard récupérées.");
        console.log("Total articles en base:", dashRes.data.articles_count);

    } catch (error) {
        console.error("❌ Échec du test:", error.response?.data || error.message);
        if (error.code === 'ECONNREFUSED') {
            console.error("💡 Assurez-vous que le serveur Node.js tourne sur le port 4000 (npm run dev)");
        }
    }
}

testFullChain();
