const fs = require('fs');

let sql = fs.readFileSync('supabase_schema_postgres_ready.sql', 'utf8');
let blocks = sql.split('CREATE TABLE IF NOT EXISTS').filter(b => b.trim() !== '');

let usersBlock = '';
let categoriesBlock = '';
let articlesBlock = '';
let otherBlocks = [];

for (let b of blocks) {
  let table = 'CREATE TABLE IF NOT EXISTS' + b;
  if (table.includes('CREATE TABLE IF NOT EXISTS "users"')) {
    usersBlock = table;
  } else if (table.includes('CREATE TABLE IF NOT EXISTS "categories"')) {
    categoriesBlock = table;
  } else if (table.includes('CREATE TABLE IF NOT EXISTS "articles"')) {
    articlesBlock = table;
  } else {
    otherBlocks.push(table);
  }
}

// Ensure proper order
let finalSql = [usersBlock, categoriesBlock, articlesBlock, ...otherBlocks].filter(s => s).join('\n\n');
fs.writeFileSync('supabase_schema_postgres_ready.sql', finalSql);
console.log('Fixed table order properly');
