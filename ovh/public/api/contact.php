<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, follow');

function respond(int $status, string $message): never
{
    http_response_code($status);
    echo json_encode(['message' => $message], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, 'Méthode non autorisée.');
}
$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
if (!in_array($host, ['insur.sn', 'www.insur.sn'], true)
    || ($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://' . $host) {
    respond(403, 'Origine de la demande non autorisée.');
}
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
    respond(415, 'Format de demande non reconnu.');
}
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 14000) {
    respond(413, 'La demande est trop volumineuse.');
}
$raw = file_get_contents('php://input', false, null, 0, 14001);
if ($raw === false || strlen($raw) > 14000) respond(413, 'La demande est trop volumineuse.');
try {
    $data = json_decode($raw, false, 32, JSON_THROW_ON_ERROR);
    if (!is_object($data)) throw new InvalidArgumentException();
} catch (Throwable $error) {
    respond(400, 'La demande est illisible. Veuillez réessayer.');
}
if (!empty($data->website)) respond(400, 'La demande n’a pas pu être traitée.');
function field(object $data, string $name, int $max): string
{
    $value = $data->{$name} ?? null;
    if (!is_string($value)) return '';
    $value = trim($value);
    return mb_strlen($value, 'UTF-8') <= $max ? $value : '';
}
if (!function_exists('mb_strlen')) respond(503, 'Le service d’envoi est temporairement indisponible.');
$nom = field($data, 'nom', 120);
$email = field($data, 'email', 200);
$telephone = field($data, 'telephone', 25);
$expertise = field($data, 'expertise', 100);
$message = field($data, 'message', 5000);
$entreprise = field($data, 'entreprise', 160);
$localisation = field($data, 'localisation', 200);
$type = $data->type ?? '';
$allowed = ['securite-cynophile', 'securite-industrielle-miniere', 'gardiennage-surveillance-humaine',
    'surete-aeroportuaire-portuaire', 'securite-prevention-incendie', 'protection-rapprochee', 'transport-fonds-valeurs', 'conseil'];
if (mb_strlen($nom, 'UTF-8') < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL)
    || !preg_match('/\A[-+0-9 ().]{7,25}\z/', $telephone)
    || !in_array($expertise, $allowed, true) || mb_strlen($message, 'UTF-8') < 15
    || ($data->consent ?? '') !== 'on' || !in_array($type, ['contact', 'devis'], true)
    || ($type === 'devis' && $localisation === '')) {
    respond(400, 'Veuillez vérifier les champs obligatoires, votre e-mail et votre consentement.');
}
$started = $data->started ?? null;
$elapsed = (int) round(microtime(true) * 1000) - (is_numeric($started) ? (float) $started : 0);
if ((!is_int($started) && !is_float($started)) || $elapsed < 2500 || $elapsed > 86400000) {
    respond(400, 'Veuillez patienter quelques secondes avant l’envoi, ou actualiser la page.');
}

// Credentials live next to www, outside the directory served by Apache.
$home = dirname(__DIR__, 2);
$config = [];
try {
    $file = $home . '/insur-config.php';
    if (is_file($file)) $config = require $file;
    if (!is_array($config)) throw new RuntimeException();
} catch (Throwable $error) {
    respond(503, 'La configuration du service d’envoi doit être vérifiée. Votre demande n’a pas été transmise.');
}
foreach (['RESEND_API_KEY', 'CONTACT_TO', 'CONTACT_FROM'] as $key) {
    $config[$key] = $config[$key] ?? (getenv($key) ?: '');
    if (!is_string($config[$key]) || trim($config[$key]) === '') {
        respond(503, 'Le service d’envoi n’est pas encore activé. Votre demande n’a pas été transmise. Vous pouvez l’enregistrer sur votre appareil.');
    }
}
if (!function_exists('curl_init') || !filter_var($config['CONTACT_TO'], FILTER_VALIDATE_EMAIL)) {
    respond(503, 'La configuration du service d’envoi doit être vérifiée. Votre demande n’a pas été transmise.');
}

// File locking makes the one-minute rate limit persistent across PHP requests.
// Only a keyed hash and timestamp are stored, never form contents or raw IPs.
$limitDir = $home . '/.insur-contact-rate-limit';
if (!is_dir($limitDir) && !@mkdir($limitDir, 0700, true) && !is_dir($limitDir)) {
    respond(503, 'L’envoi est temporairement indisponible. Veuillez réessayer ultérieurement.');
}
$ip = $_SERVER['REMOTE_ADDR'] ?? '';
if ($ip === '') respond(503, 'L’envoi est temporairement indisponible.');
$key = hash_hmac('sha256', $ip, $config['RESEND_API_KEY']);
$rate = @fopen($limitDir . '/' . $key, 'c+');
if (!$rate || !flock($rate, LOCK_EX)) respond(503, 'L’envoi est temporairement indisponible.');
$previous = (int) stream_get_contents($rate);
$now = time();
if ($now - $previous < 60) {
    flock($rate, LOCK_UN);
    fclose($rate);
    header('Retry-After: ' . max(1, 60 - ($now - $previous)));
    respond(429, 'Merci de patienter une minute avant une nouvelle demande.');
}
rewind($rate);
ftruncate($rate, 0);
$saved = fwrite($rate, (string) $now);
fflush($rate);
flock($rate, LOCK_UN);
fclose($rate);
if ($saved === false) respond(503, 'L’envoi est temporairement indisponible.');
if (random_int(1, 100) === 1) {
    foreach (glob($limitDir . '/*') ?: [] as $old) {
        if (is_file($old) && filemtime($old) < $now - 86400) @unlink($old);
    }
}

try {
    $payload = json_encode([
        'from' => $config['CONTACT_FROM'], 'to' => [$config['CONTACT_TO']], 'reply_to' => $email,
        'subject' => 'INSÛR — ' . ($type === 'devis' ? 'Demande de devis' : 'Contact'),
        'text' => implode("\n\n", ['Nom : ' . $nom, 'Entreprise : ' . $entreprise, 'E-mail : ' . $email,
            'Téléphone : ' . $telephone, 'Expertise : ' . $expertise, 'Localisation : ' . $localisation,
            'Consentement : accepté', "Message :\n" . $message]),
    ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $curl = curl_init('https://api.resend.com/emails');
    curl_setopt_array($curl, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $config['RESEND_API_KEY'], 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => $payload, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 15,
        CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS]);
    $body = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    curl_close($curl);
    $result = is_string($body) ? json_decode($body, true) : null;
    if ($status < 200 || $status >= 300 || !is_array($result) || !is_string($result['id'] ?? null) || $result['id'] === '') {
        respond(502, 'L’envoi n’a pas abouti. Veuillez réessayer ultérieurement.');
    }
    respond(200, 'Votre demande a bien été envoyée à INSÛR. Merci pour votre confiance.');
} catch (Throwable $error) {
    respond(502, 'L’envoi est temporairement indisponible. Veuillez réessayer ultérieurement.');
}
