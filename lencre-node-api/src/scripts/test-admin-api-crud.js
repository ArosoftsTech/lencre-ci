const axios = require('axios');

async function testAdminCrud() {
  const API_URL = 'http://localhost:4000/api/v1';
  
  console.log("--- 1. Login ---");
  let token;
  try {
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@lencre.ci',
      password: 'password123',
      panel: 'admin'
    });
    token = loginRes.data.access_token;
    console.log("✅ Logged in successfully!");
  } catch (error) {
    console.error("❌ Login failed:", error.response?.data || error.message);
    return;
  }

  const headers = { Authorization: `Bearer ${token}` };

  // Get a category first
  let categoryId;
  try {
    const catRes = await axios.get(`${API_URL}/categories`);
    // Note: since public routes might be blocked, let's see if this works
    const categories = catRes.data;
    if (categories && categories.length > 0) {
      categoryId = categories[0].id;
      console.log(`✅ Fetched category. ID: ${categoryId}`);
    } else {
      categoryId = 1; // Fallback
    }
  } catch (error) {
    console.log("⚠️ Failed to fetch categories publicly:", error.response?.data || error.message);
    categoryId = 1;
  }

  console.log("\n--- 2. Create Article ---");
  let articleId;
  const uniqueSlug = 'test-admin-' + Math.random().toString(36).substring(2, 7);
  try {
    const createRes = await axios.post(`${API_URL}/articles`, {
      title: 'Article Test Admin API',
      slug: uniqueSlug,
      excerpt: 'Short summary of the article.',
      content: '<p>Body content of the test article.</p>',
      category_id: categoryId,
      featured_image: 'https://picsum.photos/seed/test/800/450',
      is_trending: false,
      is_urgent: false,
      status: 'review_pending'
    }, { headers });
    
    articleId = createRes.data.id;
    console.log(`✅ Created article! ID: ${articleId}, Status: ${createRes.data.status}`);
  } catch (error) {
    console.error("❌ Create Article failed:", error.response?.data || error.message);
    return;
  }

  console.log("\n--- 3. Update Article ---");
  try {
    const updateRes = await axios.put(`${API_URL}/articles/${articleId}`, {
      title: 'Article Test Admin API Updated',
      slug: uniqueSlug,
      excerpt: 'Updated summary.',
      content: '<p>Updated content.</p>',
      category_id: categoryId,
      featured_image: 'https://picsum.photos/seed/test/800/450',
      is_trending: true,
      is_urgent: true,
      status: 'review_pending'
    }, { headers });
    console.log(`✅ Updated article! New title: ${updateRes.data.title}`);
  } catch (error) {
    console.error("❌ Update Article failed:", error.response?.data || error.message);
  }

  console.log("\n--- 4. Validate Article ---");
  try {
    const validateRes = await axios.post(`${API_URL}/articles/${articleId}/validate`, {}, { headers });
    console.log(`✅ Validated article! Message: ${validateRes.data.message}`);
  } catch (error) {
    console.error("❌ Validate Article failed:", error.response?.data || error.message);
  }

  console.log("\n--- 5. Delete Article ---");
  try {
    const deleteRes = await axios.delete(`${API_URL}/articles/${articleId}`, { headers });
    console.log(`✅ Deleted article! Message: ${deleteRes.data.message}`);
  } catch (error) {
    console.error("❌ Delete Article failed:", error.response?.data || error.message);
  }
}

testAdminCrud();
