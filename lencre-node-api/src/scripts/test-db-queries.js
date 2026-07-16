const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testQuery() {
  console.log("Testing getArticleById query...");
  const { data, error } = await supabase
    .from('articles')
    .select('*, category:categories(*), reviews:article_reviews(*), versions:article_versions(*)')
    .eq('id', 1)
    .order('created_at', { foreignTable: 'article_versions', ascending: false })
    .limit(5, { foreignTable: 'article_versions' })
    .maybeSingle();

  if (error) {
    console.error("❌ Query error:", error.message, error.details, error.hint);
  } else {
    console.log("✅ Query success! Article found:", data ? data.title : "None");
  }
}

testQuery();
