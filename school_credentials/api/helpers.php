<?php
require_once __DIR__ . '/Database.php';

session_start();
header('Content-Type: application/json; charset=utf-8');

/** JSON responses and request input in one place. */
final class Http
{
    public static function send($data, int $code = 200): void
    {
        http_response_code($code);
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }
    public static function fail(string $message, int $code = 400, array $errors = []): void
    {
        self::send(['ok' => false, 'message' => $message, 'errors' => (object)$errors], $code);
    }
    public static function body(): array
    {
        $raw = file_get_contents('php://input');
        $json = json_decode($raw ?: '', true);
        return is_array($json) ? $json : $_POST;
    }
}

/** Session-based authentication and role checks. */
final class Auth
{
    public static function isRegistrarEmail(string $email): bool
    {
        return in_array(strtolower($email), array_map('strtolower', REGISTRAR_EMAILS), true);
    }
    public static function user(): ?array
    {
        return isset($_SESSION['userid'])
            ? ['userid' => (int)$_SESSION['userid'], 'email' => $_SESSION['email'], 'role' => $_SESSION['role']]
            : null;
    }
    public static function requireRole(string $role): array
    {
        $u = self::user();
        if (!$u) Http::fail('Please log in first.', 401);
        if ($u['role'] !== $role) Http::fail('You do not have access to this page.', 403);
        return $u;
    }
}

set_exception_handler(function (Throwable $e) {
    Http::fail('Server error: ' . $e->getMessage(), 500);
});
