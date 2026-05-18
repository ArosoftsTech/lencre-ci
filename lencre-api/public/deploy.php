<?php
/**
 * Script de déploiement automatisé pour Lencre.ci API
 * Ce script configure l'environnement Laravel après l'upload des fichiers
 * 
 * SÉCURITÉ : Accès restreint par token.
 * Usage: deploy.php?token=VOTRE_TOKEN_SECRET
 * ⚠️ SUPPRIMER CE FICHIER APRÈS LE DÉPLOIEMENT
 */

// --- Security check ---
$deployToken = 'lencre_deploy_2026_secret'; // Changez ce token !
if (!isset($_GET['token']) || $_GET['token'] !== $deployToken) {
    http_response_code(403);
    die('⛔ Accès interdit. Token requis.');
}

error_reporting(E_ALL);
ini_set('display_errors', 1);
ini_set('max_execution_time', 300);

echo "<h1>🚀 Déploiement de l'API Lencre.ci</h1>";
echo "<style>body{font-family:sans-serif;max-width:800px;margin:0 auto;padding:20px;background:#1a1a2e;color:#e0e0e0} h1,h2{color:#00d4aa} .ok{color:#00ff88} .err{color:#ff4444} .warn{color:#ffaa00} pre{background:#0d1117;padding:10px;border-radius:5px;overflow-x:auto;color:#c9d1d9}</style>";

$basePath = dirname(__DIR__);

// 1. Vérifier l'environnement
echo "<h2>1. Vérification de l'environnement</h2>";
echo "PHP : " . PHP_VERSION . "<br>";
echo "Répertoire racine : " . $basePath . "<br>";

// 2. Vérifier le .env
echo "<h2>2. Configuration .env</h2>";
$envFile = $basePath . '/.env';
if (file_exists($envFile)) {
    echo "<span class='ok'>✅ Fichier .env trouvé</span><br>";
    $env = file_get_contents($envFile);
    
    // Extraire les infos clés
    preg_match('/DB_DATABASE=(.*)/', $env, $m);
    echo "Base de données : " . trim($m[1] ?? 'NON DÉFINI') . "<br>";
    preg_match('/APP_URL=(.*)/', $env, $m);
    echo "APP_URL : " . trim($m[1] ?? 'NON DÉFINI') . "<br>";
    preg_match('/APP_KEY=(.*)/', $env, $m);
    echo "APP_KEY : " . (empty(trim($m[1] ?? '')) ? '<span class="err">❌ MANQUANTE</span>' : '<span class="ok">✅ Présente</span>') . "<br>";
} else {
    echo "<span class='err'>❌ Fichier .env introuvable ! Copie du .env.production...</span><br>";
    if (file_exists($basePath . '/.env.production')) {
        copy($basePath . '/.env.production', $envFile);
        echo "<span class='ok'>✅ .env créé à partir de .env.production</span><br>";
    }
}

// 3. Vérifier vendor
echo "<h2>3. Vérification des dépendances</h2>";
if (file_exists($basePath . '/vendor/autoload.php')) {
    echo "<span class='ok'>✅ vendor/autoload.php trouvé</span><br>";
} else {
    echo "<span class='err'>❌ vendor manquant ! Tentative de composer install...</span><br>";
    $output = shell_exec('cd ' . escapeshellarg($basePath) . ' && composer install --no-dev --optimize-autoloader 2>&1');
    echo "<pre>" . htmlspecialchars($output ?? 'Pas de sortie') . "</pre>";
}

// 4. Nettoyer les caches
echo "<h2>4. Nettoyage des caches</h2>";
$cacheFiles = ['services.php', 'packages.php', 'config.php', 'routes-v7.php', 'events.php'];
$cachePath = $basePath . '/bootstrap/cache/';
foreach ($cacheFiles as $f) {
    if (file_exists($cachePath . $f)) {
        unlink($cachePath . $f);
        echo "Supprimé : bootstrap/cache/$f<br>";
    }
}
echo "<span class='ok'>✅ Caches nettoyés</span><br>";

// 5. Permissions storage
echo "<h2>5. Permissions</h2>";
$storageDirs = ['app', 'app/public', 'app/private', 'framework', 'framework/cache', 'framework/cache/data', 
                'framework/sessions', 'framework/views', 'logs'];
foreach ($storageDirs as $dir) {
    $fullPath = $basePath . '/storage/' . $dir;
    if (!is_dir($fullPath)) {
        mkdir($fullPath, 0775, true);
        echo "Créé : storage/$dir<br>";
    }
    @chmod($fullPath, 0775);
}
@chmod($basePath . '/storage', 0775);
@chmod($basePath . '/bootstrap/cache', 0775);
echo "<span class='ok'>✅ Permissions configurées (0775)</span><br>";

// 6. Lien symbolique storage -> public
echo "<h2>6. Lien symbolique Storage</h2>";
$link = $basePath . '/public/storage';
if (is_link($link)) {
    unlink($link);
}
$target = $basePath . '/storage/app/public';
if (symlink($target, $link)) {
    echo "<span class='ok'>✅ Lien symbolique créé</span><br>";
} else {
    echo "<span class='warn'>⚠️ Impossible de créer le lien symbolique (normal sur certains hébergements)</span><br>";
}

// 7. Artisan commands
echo "<h2>7. Commandes Artisan</h2>";
$commands = [
    'config:clear' => 'Nettoyage config',
    'route:clear' => 'Nettoyage routes',
    'view:clear' => 'Nettoyage vues',
    'cache:clear' => 'Nettoyage cache',
    'config:cache' => 'Cache config',
    'route:cache' => 'Cache routes',
];
foreach ($commands as $cmd => $label) {
    $output = shell_exec('cd ' . escapeshellarg($basePath) . " && php artisan $cmd 2>&1");
    echo "$label : <span class='ok'>" . trim($output ?? 'OK') . "</span><br>";
}

// 8. Test de connexion DB
echo "<h2>8. Test de connexion base de données</h2>";
try {
    $env = file_get_contents($envFile);
    preg_match('/DB_HOST=(.*)/', $env, $h);
    preg_match('/DB_DATABASE=(.*)/', $env, $d);
    preg_match('/DB_USERNAME=(.*)/', $env, $u);
    preg_match('/DB_PASSWORD=(.*)/', $env, $p);
    
    $host = trim($h[1] ?? 'localhost');
    $db = trim($d[1] ?? '');
    $user = trim($u[1] ?? '');
    $pass = trim($p[1] ?? '');
    
    $pdo = new PDO("mysql:host=$host;dbname=$db", $user, $pass);
    echo "<span class='ok'>✅ Connexion réussie à '$db'</span><br>";
    
    $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    echo "Tables trouvées : " . count($tables) . "<br>";
    foreach ($tables as $table) {
        $count = $pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
        echo "- $table : $count lignes<br>";
    }
} catch (Exception $e) {
    echo "<span class='err'>❌ Erreur DB : " . $e->getMessage() . "</span><br>";
}

// 9. Migrations
echo "<h2>9. Migrations</h2>";
if (count($tables ?? []) == 0) {
    echo "Base vide - Exécution des migrations...<br>";
    $output = shell_exec('cd ' . escapeshellarg($basePath) . ' && php artisan migrate --force 2>&1');
    echo "<pre>" . htmlspecialchars($output ?? '') . "</pre>";
} else {
    echo "<span class='ok'>✅ Tables déjà présentes, pas de migration nécessaire</span><br>";
}

echo "<h2>10. Résultat</h2>";
echo "<span class='ok' style='font-size:24px'>🎉 Déploiement terminé !</span><br><br>";
echo "<a href='/api/v1/articles' style='color:#00d4aa'>→ Tester l'API Articles</a><br>";
echo "<br><span class='warn'>⚠️ SUPPRIMEZ CE FICHIER APRÈS LE DÉPLOIEMENT (deploy.php)</span>";
