<?php
declare(strict_types=1);

namespace Cirn\Auth;

use PDO;
use RuntimeException;

final class CaseAuthorizer
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function assertCanRead(string $userId, string $caseId): void
    {
        $this->assertPermission($userId, $caseId, 'can_read');
    }

    public function assertCanAppend(string $userId, string $caseId): void
    {
        $this->assertPermission($userId, $caseId, 'can_append');
    }

    private function assertPermission(string $userId, string $caseId, string $permission): void
    {
        if (!in_array($permission, ['can_read', 'can_append'], true)) {
            throw new \LogicException('Unsupported permission check.');
        }
        $sql = "SELECT cp.$permission
                FROM case_permissions cp
                INNER JOIN cases c ON c.id = cp.case_id
                INNER JOIN users u ON u.id = cp.user_id AND u.tenant_id = c.tenant_id
                INNER JOIN memberships m ON m.user_id = u.id AND m.tenant_id = c.tenant_id
                WHERE cp.user_id = ? AND cp.case_id = ?";
        $statement = $this->pdo->prepare($sql);
        $statement->execute([$userId, $caseId]);
        if (!$statement->fetchColumn()) {
            throw new RuntimeException('Permission denied.', 403);
        }
    }
}
