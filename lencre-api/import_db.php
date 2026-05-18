<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Importation complète de la base de données</h1>";

try {
    // 1. Récupération des accès depuis le fichier .env
    $env = file_get_contents(__DIR__ . '/../.env');
    preg_match('/DB_DATABASE=(.*)/', $env, $dbMatches);
    $db = trim($dbMatches[1] ?? '');
    preg_match('/DB_USERNAME=(.*)/', $env, $userMatches);
    $user = trim($userMatches[1] ?? '');
    preg_match('/DB_PASSWORD=(.*)/', $env, $passMatches);
    $pass = trim($passMatches[1] ?? '');

    $pdo = new PDO("mysql:host=localhost;dbname=$db", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "✅ Connexion à la base de données réussie.<br>";

    // 2. Lecture du fichier SQL
    $sqlFile = __DIR__ . '/db_demsy.sql';
    if (!file_exists($sqlFile)) {
        die("❌ Le fichier db_demsy.sql est introuvable sur le serveur.");
    }
    
    $sqlContent = file_get_contents($sqlFile);
    
    // 3. Nettoyage de sécurité (Retirer les CREATE DATABASE et USE qui bloquent sur cPanel)
    $sqlContent = preg_replace('/CREATE DATABASE IF NOT EXISTS `lencre_api`[^;]+;/', '', $sqlContent);
    $sqlContent = preg_replace('/USE `lencre_api`;/', '', $sqlContent);

    // 4. Exécution du script SQL
    echo "Exécution des requêtes SQL en cours...<br>";
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 0;");
    
    // Nettoyage préalable pour éviter les doublons
    $pdo->exec("DROP TABLE IF EXISTS `article_reviews`, `article_versions`, `activity_logs`, `articles`, `categories`, `users`, `company_profiles`, `media`, `sessions`, `failed_jobs`, `jobs`, `job_batches`, `job_offers`, `multimedia`, `password_reset_tokens`, `cache`, `cache_locks`;");

    $pdo->exec($sqlContent);
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 1;");

    echo "🎉 <strong>Importation terminée avec succès !</strong><br>";
    echo "Toutes les tables et données ont été restaurées.<br>";

    // Optionnel : compter les articles pour vérifier
    $count = $pdo->query("SELECT COUNT(*) FROM articles")->fetchColumn();
    echo "Nombre d'articles trouvés dans la base : <strong>$count</strong><br>";

} catch (\PDOException $e) {
    echo "<div style='color:red;'>❌ Erreur SQL : " . $e->getMessage() . "</div>";
} catch (\Exception $e) {
    echo "<div style='color:red;'>❌ Erreur : " . $e->getMessage() . "</div>";
}

echo "<br><br><a href='/api/v1/articles'>Voir les articles (API)</a>";
