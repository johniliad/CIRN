<?php
declare(strict_types=1);

$autoload = dirname(__DIR__) . '/vendor/autoload.php';
if (is_file($autoload)) {
    require $autoload;
} else {
    spl_autoload_register(static function (string $class): void {
        if (str_starts_with($class, 'Cirn\\')) {
            require dirname(__DIR__) . '/src/' . str_replace('\\', '/', substr($class, 5)) . '.php';
        }
    });
}

use Cirn\Auth\CaseAuthorizer;
use Cirn\CaseEventRepository;
use Cirn\SyncController;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as Handler;
use Slim\Factory\AppFactory;
use Slim\Psr7\Response;

$app = AppFactory::create();
$app->addErrorMiddleware(false, false, false);

$app->add(function (Request $request, Handler $handler): ResponseInterface {
    $httpsRequired = getenv('CIRN_REQUIRE_TLS') !== 'no';
    $forwarded = strtolower((string)$request->getHeaderLine('x-forwarded-proto'));
    if ($httpsRequired && $forwarded !== 'https' && $request->getUri()->getScheme() !== 'https') {
        return new Response(426);
    }

    // Apache .htaccess is the primary origin-secret gate. This PHP check is defense
    // in depth for deployments where the same secret is also exposed as an environment variable.
    $expectedOriginSecret = getenv('CIRN_ORIGIN_SECRET') ?: '';
    if ($expectedOriginSecret !== '' && !hash_equals($expectedOriginSecret, $request->getHeaderLine('x-origin-secret'))) {
        return new Response(403);
    }

    $serviceUserId = getenv('CIRN_SERVICE_USER_ID') ?: '00000000-0000-4000-8000-000000000000';
    if (!preg_match('/^[0-9a-fA-F-]{36}$/', $serviceUserId)) {
        return new Response(500);
    }
    return $handler->handle($request->withAttribute('cirnUserId', $serviceUserId));
});

$app->add(function (Request $request, Handler $handler): ResponseInterface {
    try {
        return $handler->handle($request);
    } catch (RuntimeException $error) {
        $status = in_array($error->getCode(), [401, 403, 409], true) ? $error->getCode() : 500;
        $response = new Response($status);
        $response->getBody()->write(json_encode(['error' => $status === 409 ? 'human_review_required' : 'request_failed']));
        return $response->withHeader('Content-Type', 'application/json');
    } catch (InvalidArgumentException $error) {
        $response = new Response(400);
        $response->getBody()->write(json_encode(['error' => 'invalid_request']));
        return $response->withHeader('Content-Type', 'application/json');
    }
});

function jsonResponse(array $payload, int $status = 200): ResponseInterface
{
    $response = new Response($status);
    $response->getBody()->write(json_encode($payload, JSON_THROW_ON_ERROR));
    return $response->withHeader('Content-Type', 'application/json');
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

$app->get('/api/v1/health', fn(Request $request, Response $response): ResponseInterface => jsonResponse(['status' => 'ok', 'time' => gmdate('c')]));
$app->get('/api/v1/capabilities', fn(Request $request, Response $response): ResponseInterface => jsonResponse([
    'sync' => true,
    'localFirst' => true,
    'legalTimeConflictReview' => true,
    'idempotentAppend' => true,
    'serverSideCaseAuthorization' => true,
    'identityModel' => 'origin-secret plus configured service user',
]));

$app->post('/api/v1/cases', function (Request $request): ResponseInterface {
    $pdo = pdoFromEnvironment();
    return (new SyncController(new CaseEventRepository($pdo), new CaseAuthorizer($pdo), $pdo))->createCase($request);
});
$app->get('/api/v1/cases/{id}/changes', function (Request $request): ResponseInterface {
    $pdo = pdoFromEnvironment();
    return (new SyncController(new CaseEventRepository($pdo), new CaseAuthorizer($pdo), $pdo))->getChanges($request);
});
$app->post('/api/v1/cases/{id}/events', function (Request $request): ResponseInterface {
    $pdo = pdoFromEnvironment();
    return (new SyncController(new CaseEventRepository($pdo), new CaseAuthorizer($pdo), $pdo))->appendEvents($request);
});
$app->post('/api/v1/cases/{id}/anchors', function (Request $request): ResponseInterface {
    $pdo = pdoFromEnvironment();
    return (new SyncController(new CaseEventRepository($pdo), new CaseAuthorizer($pdo), $pdo))->recordAnchor($request);
});

$app->run();
