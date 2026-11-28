<?php
declare(strict_types=1);

use Cirn\Auth\CaseAuthorizer;
use Cirn\CaseEventRepository;

// This front controller intentionally avoids Composer/Slim so the optional service
// can run on ordinary PHP shared hosting. Copy the server-optional/src directory
// beside public/ or set CIRN_SERVER_ROOT to the server-optional directory.
$serverRoot = getenv('CIRN_SERVER_ROOT') ?: dirname(__DIR__);
if (!is_file($serverRoot . '/src/CaseEventRepository.php') && is_file(__DIR__ . '/src/CaseEventRepository.php')) {
    $serverRoot = __DIR__;
}

spl_autoload_register(static function (string $class) use ($serverRoot): void {
    if (str_starts_with($class, 'Cirn\\')) {
        $file = $serverRoot . '/src/' . str_replace('\\', '/', substr($class, 5)) . '.php';
        if (is_file($file)) {
            require $file;
        }
    }
});

function jsonResponse(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_THROW_ON_ERROR);
    exit;
}

function requestJson(): array
{
    $body = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($body)) {
        jsonResponse(['error' => 'invalid_request'], 400);
    }
    return $body;
}

function pdoFromEnvironment(): PDO
{
    $dsn = getenv('CIRN_MYSQL_DSN') ?: 'mysql:host=127.0.0.1;dbname=cirn;charset=utf8mb4';
    return new PDO($dsn, getenv('CIRN_MYSQL_USER') ?: 'cirn', getenv('CIRN_MYSQL_PASSWORD') ?: '', [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function routeTarget(): array
{
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $script = $_SERVER['SCRIPT_NAME'] ?? '';
    if ($script !== '' && str_starts_with($path, $script)) {
        $path = substr($path, strlen($script)) ?: '/';
    }
    return [strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET'), $path];
}

function serviceUserId(): string
{
    $userId = getenv('CIRN_SERVICE_USER_ID') ?: '00000000-0000-4000-8000-000000000000';
    if (!preg_match('/^[0-9a-fA-F-]{36}$/', $userId)) {
        jsonResponse(['error' => 'server_configuration_invalid'], 500);
    }
    return $userId;
}

function tenantForUser(PDO $pdo, string $userId): string
{
    $statement = $pdo->prepare('SELECT tenant_id FROM users WHERE id=?');
    $statement->execute([$userId]);
    $tenant = $statement->fetchColumn();
    if (!is_string($tenant)) {
        throw new RuntimeException('Unknown user tenant.', 403);
    }
    return $tenant;
}

try {
    $httpsRequired = getenv('CIRN_REQUIRE_TLS') !== 'no';
    $forwarded = strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    if ($httpsRequired && $forwarded !== 'https' && $scheme !== 'https') {
        jsonResponse(['error' => 'tls_required'], 426);
    }

    // Apache .htaccess is the primary origin-secret gate. This is defense in depth
    // when the secret is also supplied to PHP as CIRN_ORIGIN_SECRET.
    $expectedOriginSecret = getenv('CIRN_ORIGIN_SECRET') ?: '';
    $providedOriginSecret = (string)($_SERVER['HTTP_X_ORIGIN_SECRET'] ?? '');
    if ($expectedOriginSecret !== '' && !hash_equals($expectedOriginSecret, $providedOriginSecret)) {
        jsonResponse(['error' => 'forbidden'], 403);
    }

    [$method, $path] = routeTarget();
    if ($method === 'GET' && $path === '/api/v1/health') {
        jsonResponse(['status' => 'ok', 'time' => gmdate('c')]);
    }
    if ($method === 'GET' && $path === '/api/v1/capabilities') {
        jsonResponse([
            'sync' => true,
            'localFirst' => true,
            'legalTimeConflictReview' => true,
            'idempotentAppend' => true,
            'serverSideCaseAuthorization' => true,
            'identityModel' => 'origin-secret plus configured service user',
            'runtime' => 'zero-dependency-php',
        ]);
    }

    if (!preg_match('#^/api/v1/cases(?:/([0-9a-fA-F-]{36})(/(changes|events|anchors))?)?$#', $path, $matches)) {
        jsonResponse(['error' => 'not_found'], 404);
    }

    $pdo = pdoFromEnvironment();
    $repository = new CaseEventRepository($pdo);
    $authorizer = new CaseAuthorizer($pdo);
    $userId = serviceUserId();
    $caseId = $matches[1] ?? '';
    $operation = $matches[3] ?? '';

    if ($method === 'POST' && $caseId === '' && $operation === '') {
        $body = requestJson();
        $newCaseId = (string)($body['caseId'] ?? '');
        if (!preg_match('/^[0-9a-fA-F-]{36}$/', $newCaseId)) {
            jsonResponse(['error' => 'invalid_case_id'], 400);
        }
        $result = $repository->createCase(tenantForUser($pdo, $userId), $userId, $newCaseId, json_encode($body, JSON_THROW_ON_ERROR));
        jsonResponse($result, 201);
    }

    if ($caseId === '') {
        jsonResponse(['error' => 'not_found'], 404);
    }

    if ($method === 'GET' && $operation === 'changes') {
        $authorizer->assertCanRead($userId, $caseId);
        $cursor = isset($_GET['cursor']) ? (string)$_GET['cursor'] : null;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 100;
        jsonResponse($repository->changes($caseId, $cursor, $limit));
    }

    if ($method === 'POST' && $operation === 'events') {
        $authorizer->assertCanAppend($userId, $caseId);
        $body = requestJson();
        $event = $body['event'] ?? null;
        if (!is_array($event)) {
            jsonResponse(['error' => 'event_required'], 400);
        }
        $expectedRevision = (int)($body['expectedRevision'] ?? -1);
        $idempotencyKey = (string)($body['idempotencyKey'] ?? '');
        if ($idempotencyKey === '' || strlen($idempotencyKey) > 200) {
            jsonResponse(['error' => 'idempotency_key_required'], 400);
        }
        jsonResponse($repository->append($caseId, $event, $expectedRevision, $idempotencyKey), 202);
    }

    if ($method === 'POST' && $operation === 'anchors') {
        $authorizer->assertCanAppend($userId, $caseId);
        jsonResponse($repository->recordAnchor($caseId, requestJson()), 201);
    }

    jsonResponse(['error' => 'not_found'], 404);
} catch (RuntimeException $error) {
    $status = in_array($error->getCode(), [401, 403, 409], true) ? $error->getCode() : 500;
    jsonResponse(['error' => $status === 409 ? 'human_review_required' : 'request_failed'], $status);
} catch (InvalidArgumentException $error) {
    jsonResponse(['error' => 'invalid_request'], 400);
} catch (Throwable $error) {
    jsonResponse(['error' => 'request_failed'], 500);
}
