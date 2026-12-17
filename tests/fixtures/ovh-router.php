<?php
// Local PHP-server router for export QA only. Production uses Apache .htaccess.
$root = $_SERVER['DOCUMENT_ROOT'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (!is_string($path) || str_contains($path, '..') || preg_match('#(^|/)\.#', $path)) {
    http_response_code(403);
    exit;
}
if (preg_match('#^(.+)/+$#', $path, $match) && is_file($root . $match[1] . '.html')) {
    $query = parse_url($_SERVER['REQUEST_URI'], PHP_URL_QUERY);
    header('Location: http://' . $_SERVER['HTTP_HOST'] . $match[1] . ($query ? '?' . $query : ''), true, 308);
    exit;
}
if ($path === '/api/contact') {
    require $root . '/api/contact.php';
    exit;
}
if ($path === '/') $path = '/index.html';
if (is_file($root . $path)) return false;
if (is_file($root . $path . '.html')) {
    header('Content-Type: text/html; charset=utf-8');
    readfile($root . $path . '.html');
    exit;
}
http_response_code(404);
header('X-Robots-Tag: noindex, follow');
header('Content-Type: text/html; charset=utf-8');
readfile($root . '/404.html');
