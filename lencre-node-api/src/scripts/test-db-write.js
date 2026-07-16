const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'd:/Projets Dev/Lencre-ci/lencre-node-api/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testWrite() {
  console.log("Testing insert/update operations on 'articles' table...");
  
  // 1. Get a valid user and category to use as foreign keys
  const { data: user } = await supabase.from('users').select('id').limit(1).single();
  const { data: category } = await supabase.from('categories').select('id').limit(1).single();
  
  if (!user || !category) {
    console.error("❌ Need at least one user and category in the DB to test.");
    return;
  }
  
  console.log(`Using user ID: ${user.id}, category ID: ${category.id}`);
  
  // 2. Insert test article
  const testSlug = 'test-slug-' + Math.random().toString(36).substring(2, 7);
  const { data: inserted, error: insertError } = await supabase
    .from('articles')
    .insert([
      {
        title: 'Test Article Writing',
        slug: testSlug,
        content: 'This is some test content.',
        category_id: category.id,
        author_id: user.id,
        status: 'draft',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ])
    .select()
    .single();

  if (insertError) {
    console.error("❌ Insert error:", insertError.message, insertError.details);
    return;
  }
  
  console.log("✅ Insert success! ID:", inserted.id);

  // 3. Update test article
  const { data: updated, error: updateError } = await supabase
    .from('articles')
    .update({ title: 'Test Article Writing Updated' })
    .eq('id', inserted.id)
    .select()
    .single();

  if (updateError) {
    console.error("❌ Update error:", updateError.message, updateError.details);
  } else {
    console.log("✅ Update success! New title:", updated.title);
  }

  // 4. Delete test article
  const { error: deleteError } = await supabase
    .from('articles')
    .delete()
    .eq('id', inserted.id);

  if (deleteError) {
    console.error("❌ Delete error:", deleteError.message, deleteError.details);
  } else {
    console.log("✅ Delete success!");
  }
}

testWrite();
