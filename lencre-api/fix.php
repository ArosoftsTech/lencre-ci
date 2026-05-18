<?php
// Script de réparation pour Lencre.ci
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Réparation de l'API en cours...</h1>";

// 1. Vider les caches
try {
    echo "Nettoyage forcé des fichiers de cache internes...<br>";
    $cachePath = __DIR__ . '/../bootstrap/cache/';
    $files = ['services.php', 'packages.php', 'config.php', 'routes-v7.php'];
    foreach ($files as $file) {
        if (file_exists($cachePath . $file)) {
            unlink($cachePath . $file);
            echo "- Supprimé : $file<br>";
        }
    }
    shell_exec('php artisan config:clear');
    shell_exec('php artisan cache:clear');
    echo "✅ Caches nettoyés en profondeur.<br>";
} catch (\Exception $e) {
    echo "❌ Erreur cache : " . $e->getMessage() . "<br>";
}

// 2. Créer le lien symbolique pour les images
$storageFolder = __DIR__ . '/../storage/app/public';
$linkFolder = __DIR__ . '/storage';

if (file_exists($linkFolder)) {
    echo "Le lien 'storage' existe déjà. Suppression pour réinitialisation...<br>";
    if (is_link($linkFolder)) {
        unlink($linkFolder);
    } else {
        rename($linkFolder, $linkFolder . '_backup_' . time());
    }
}

if (symlink($storageFolder, $linkFolder)) {
    echo "✅ Lien symbolique créé avec succès pour les images.<br>";
} else {
    echo "❌ Échec de la création du lien symbolique.<br>";
}

// 3. Vérification de la base de données
echo "<h2>Test de connexion :</h2>";
try {
    $env = file_get_contents(__DIR__ . '/../.env');
    
    preg_match('/DB_DATABASE=(.*)/', $env, $dbMatches);
    $db = trim($dbMatches[1] ?? '');
    
    preg_match('/DB_USERNAME=(.*)/', $env, $userMatches);
    $user = trim($userMatches[1] ?? '');
    
    preg_match('/DB_PASSWORD=(.*)/', $env, $passMatches);
    $pass = trim($passMatches[1] ?? '');
    
    $pdo = new PDO("mysql:host=localhost;dbname=$db", $user, $pass);
    echo "✅ CONNEXION RÉUSSIE !<br>";
    
    $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    echo "Nombre de tables trouvées : " . count($tables) . "<br>";
    
    if (count($tables) > 0) {
        foreach ($tables as $table) {
            $count = $pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
            echo "- $table : $count lignes<br>";
        }
        
        echo "<h2>Test de requête Articles :</h2>";
        try {
            $sql = "SELECT a.*, c.name as cat_name, u.name as author_name 
                    FROM articles a 
                    LEFT JOIN categories c ON a.category_id = c.id 
                    LEFT JOIN users u ON a.author_id = u.id 
                    LIMIT 1";
            $test = $pdo->query($sql)->fetch(PDO::FETCH_ASSOC);
            if ($test) {
                echo "✅ Requête réussie ! Un article a été trouvé : " . $test['title'] . "<br>";
            } else {
                echo "ℹ️ La requête a fonctionné mais aucun article n'a été trouvé (table vide ?).<br>";
            }
        } catch (\Exception $e) {
            echo "<div style='color: red; background: #fee; padding: 10px; border: 1px solid red;'>";
            echo "❌ ERREUR SQL DIRECTE : " . $e->getMessage();
            echo "</div>";
        }
    } else {
        echo "⚠️ ALERTE : La base de données est vide.<br>";
    }
} catch (\Exception $e) {
    echo "❌ Impossible de se connecter à la base : " . $e->getMessage() . "<br>";
}

echo "<h2>Vérification de la configuration</h2>";
if (str_contains($env, 'APP_KEY=base64:')) {
    echo "✅ APP_KEY est présente.<br>";
} else {
    echo "❌ APP_KEY manquante !<br>";
}

echo "<h2>Dernières erreurs (Logs)</h2>";
$logFile = __DIR__ . '/../storage/logs/laravel.log';
if (file_exists($logFile)) {
    $logs = file($logFile);
    $lastLogs = array_slice($logs, -50);
    echo "<pre style='background: #333; color: #fff; padding: 10px; overflow: auto; max-height: 400px; font-family: monospace; font-size: 12px;'>";
    foreach ($lastLogs as $line) {
        echo htmlspecialchars($line);
    }
    echo "</pre>";
} else {
    echo "Aucun fichier de log trouvé dans storage/logs/laravel.log<br>";
}

echo "<br><br><a href='/'>Retour au site</a>";
