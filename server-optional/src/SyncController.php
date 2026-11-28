<?php
declare(strict_types=1);

namespace Cirn;

use Cirn\Auth\CaseAuthorizer;
use PDO;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Slim\Psr7\Response;

final class SyncController
{
    public function __construct(
        private readonly CaseEventRepository $repository,
        private readonly CaseAuthorizer $authorizer,
        private readonly PDO $pdo
    ) {
    }

    public function createCase(ServerRequestInterface $request): ResponseInterface
    {
        $userId = $this->authenticatedUser($request);
        $tenantId = $this->tenantForUser($userId);
        $body = $this->jsonBody($request);
        $caseId = (string)($body['caseId'] ?? '');
        if (!preg_match('/^[0-9a-fA-F-]{36}$/', $caseId)) {
            return $this->json(['error' => 'invalid_case_id'], 400);
        }
        $result = $this->repository->createCase($tenantId, $userId, $caseId, json_encode($body, JSON_THROW_ON_ERROR));
        return $this->json($result, 201);
    }

    public function getChanges(ServerRequestInterface $request): ResponseInterface
    {
        $userId = $this->authenticatedUser($request);
        $caseId = (string)$request->getAttribute('id');
        $this->authorizer->assertCanRead($userId, $caseId);
        $query = $request->getQueryParams();
        $cursor = isset($query['cursor']) ? (string)$query['cursor'] : null;
        $limit = isset($query['limit']) ? (int)$query['limit'] : 100;
        return $this->json($this->repository->changes($caseId, $cursor, $limit));
    }

    public function appendEvents(ServerRequestInterface $request): ResponseInterface
    {
        $userId = $this->authenticatedUser($request);
        $caseId = (string)$request->getAttribute('id');
        $this->authorizer->assertCanAppend($userId, $caseId);
        $body = $this->jsonBody($request);
        $event = $body['event'] ?? null;
        if (!is_array($event)) {
            return $this->json(['error' => 'event_required'], 400);
        }
        $expectedRevision = (int)($body['expectedRevision'] ?? -1);
        $idempotencyKey = (string)($body['idempotencyKey'] ?? '');
        if ($idempotencyKey === '' || strlen($idempotencyKey) > 200) {
            return $this->json(['error' => 'idempotency_key_required'], 400);
        }
        return $this->json($this->repository->append($caseId, $event, $expectedRevision, $idempotencyKey), 202);
    }

    public function recordAnchor(ServerRequestInterface $request): ResponseInterface
    {
        $userId = $this->authenticatedUser($request);
        $caseId = (string)$request->getAttribute('id');
        $this->authorizer->assertCanAppend($userId, $caseId);
        return $this->json($this->repository->recordAnchor($caseId, $this->jsonBody($request)), 201);
    }

    private function authenticatedUser(ServerRequestInterface $request): string
    {
        $userId = (string)$request->getAttribute('cirnUserId');
        if ($userId === '') {
            throw new \RuntimeException('Authentication required.', 401);
        }
        return $userId;
    }

    private function tenantForUser(string $userId): string
    {
        $statement = $this->pdo->prepare('SELECT tenant_id FROM users WHERE id=?');
        $statement->execute([$userId]);
        $tenant = $statement->fetchColumn();
        if (!is_string($tenant)) {
            throw new \RuntimeException('Unknown user tenant.', 403);
        }
        return $tenant;
    }

    private function jsonBody(ServerRequestInterface $request): array
    {
        $body = json_decode((string)$request->getBody(), true);
        if (!is_array($body)) {
            throw new \InvalidArgumentException('A JSON object request body is required.');
        }
        return $body;
    }

    private function json(array $payload, int $status = 200): ResponseInterface
    {
        $response = new Response($status);
        $response->getBody()->write(json_encode($payload, JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
