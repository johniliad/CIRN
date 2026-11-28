<?php
declare(strict_types=1);

namespace Cirn;

use Cirn\Auth\CaseAuthorizer;
use PDO;

final class SyncController
{
    public function __construct(
        private readonly CaseEventRepository $repository,
        private readonly CaseAuthorizer $authorizer,
        private readonly PDO $pdo
    ) {
    }

    public function createCase(string $userId, array $body): array
    {
        $tenantId = $this->tenantForUser($userId);
        $caseId = (string)($body['caseId'] ?? '');
        if (!preg_match('/^[0-9a-fA-F-]{36}$/', $caseId)) {
            throw new \InvalidArgumentException('A UUID case identifier is required.');
        }
        return $this->repository->createCase($tenantId, $userId, $caseId, json_encode($body, JSON_THROW_ON_ERROR));
    }

    public function getChanges(string $userId, string $caseId, array $query): array
    {
        $this->authorizer->assertCanRead($userId, $caseId);
        $cursor = isset($query['cursor']) ? (string)$query['cursor'] : null;
        $limit = isset($query['limit']) ? (int)$query['limit'] : 100;
        return $this->repository->changes($caseId, $cursor, $limit);
    }

    public function appendEvents(string $userId, string $caseId, array $body): array
    {
        $this->authorizer->assertCanAppend($userId, $caseId);
        $event = $body['event'] ?? null;
        if (!is_array($event)) {
            throw new \InvalidArgumentException('An event object is required.');
        }
        $expectedRevision = (int)($body['expectedRevision'] ?? -1);
        $idempotencyKey = (string)($body['idempotencyKey'] ?? '');
        if ($idempotencyKey === '' || strlen($idempotencyKey) > 200) {
            throw new \InvalidArgumentException('A bounded idempotency key is required.');
        }
        return $this->repository->append($caseId, $event, $expectedRevision, $idempotencyKey);
    }

    public function recordAnchor(string $userId, string $caseId, array $body): array
    {
        $this->authorizer->assertCanAppend($userId, $caseId);
        return $this->repository->recordAnchor($caseId, $body);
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
}
