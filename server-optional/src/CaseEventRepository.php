<?php
declare(strict_types=1);

namespace Cirn;

use PDO;
use RuntimeException;

final class CaseEventRepository
{
    public function __construct(private readonly PDO $pdo)
    {
        $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    }

    public function createCase(string $tenantId, string $userId, string $caseId, string $payload): array
    {
        $this->pdo->beginTransaction();
        try {
            $statement = $this->pdo->prepare('INSERT INTO cases(id,tenant_id,revision,created_at) VALUES(?,?,0,?)');
            $statement->execute([$caseId, $tenantId, gmdate('c')]);
            $this->pdo->prepare('INSERT INTO revisions(case_id,revision) VALUES(?,0)')->execute([$caseId]);
            $this->pdo->prepare('INSERT INTO case_permissions(case_id,user_id,can_read,can_append) VALUES(?,?,1,1)')->execute([$caseId, $userId]);
            $this->pdo->prepare('INSERT INTO audit(tenant_id,user_id,case_id,operation,created_at) VALUES(?,?,?,?,?)')
                ->execute([$tenantId, $userId, $caseId, 'CASE_CREATED', gmdate('c')]);
            $this->pdo->commit();
            return ['caseId' => $caseId, 'revision' => 0, 'payloadHash' => hash('sha256', $payload)];
        } catch (\Throwable $error) {
            $this->pdo->rollBack();
            throw $error;
        }
    }

    public function append(string $caseId, array $event, int $expectedRevision, string $idempotencyKey): array
    {
        $this->assertServerReceiveTimeAcceptable($event);
        $this->pdo->beginTransaction();
        try {
            $statement = $this->pdo->prepare('SELECT event_id FROM events WHERE case_id=? AND idempotency_key=?');
            $statement->execute([$caseId, $idempotencyKey]);
            $existing = $statement->fetchColumn();
            if (is_string($existing)) {
                $this->pdo->commit();
                return ['duplicate' => true, 'eventId' => $existing];
            }

            $statement = $this->pdo->prepare('SELECT revision FROM revisions WHERE case_id=? FOR UPDATE');
            $statement->execute([$caseId]);
            $revision = $statement->fetchColumn();
            if ($revision === false || (int)$revision !== $expectedRevision) {
                $this->pdo->rollBack();
                throw new RuntimeException('Revision conflict requires human review.', 409);
            }
            $this->assertLegalTimeNotConflicting($caseId, $event);

            $eventId = (string)($event['id'] ?? '');
            if (!preg_match('/^[0-9a-fA-F-]{36}$/', $eventId)) {
                throw new \InvalidArgumentException('A UUID event identifier is required.');
            }
            $sequence = (int)($event['sequence'] ?? -1);
            if ($sequence !== $expectedRevision + 1) {
                throw new RuntimeException('Event sequence conflict requires human review.', 409);
            }
            $statement = $this->pdo->prepare('INSERT INTO events(case_id,event_id,sequence,expected_revision,idempotency_key,payload,created_at) VALUES(?,?,?,?,?,?,?)');
            $statement->execute([$caseId, $eventId, $sequence, $expectedRevision, $idempotencyKey, json_encode($event, JSON_THROW_ON_ERROR), gmdate('c')]);
            $this->pdo->prepare('UPDATE revisions SET revision=revision+1 WHERE case_id=?')->execute([$caseId]);
            $this->pdo->commit();
            return ['duplicate' => false, 'eventId' => $eventId, 'revision' => $expectedRevision + 1];
        } catch (\Throwable $error) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $error;
        }
    }

    public function changes(string $caseId, ?string $cursor, int $limit): array
    {
        $limit = max(1, min(200, $limit));
        $after = $cursor === null ? -1 : (int)$cursor;
        $statement = $this->pdo->prepare('SELECT sequence,payload FROM events WHERE case_id=? AND sequence>? ORDER BY sequence LIMIT ?');
        $statement->bindValue(1, $caseId);
        $statement->bindValue(2, $after, PDO::PARAM_INT);
        $statement->bindValue(3, $limit, PDO::PARAM_INT);
        $statement->execute();
        $rows = $statement->fetchAll(PDO::FETCH_ASSOC);
        $events = array_map(static fn(array $row): array => json_decode((string)$row['payload'], true, 512, JSON_THROW_ON_ERROR), $rows);
        $last = end($rows);
        return ['events' => $events, 'nextCursor' => $last ? (string)$last['sequence'] : $cursor];
    }

    public function recordAnchor(string $caseId, array $anchor): array
    {
        $anchorId = (string)($anchor['id'] ?? '');
        $kind = (string)($anchor['kind'] ?? '');
        if ($anchorId === '' || $kind === '') {
            throw new \InvalidArgumentException('Anchor id and kind are required.');
        }
        $statement = $this->pdo->prepare('INSERT INTO anchors(case_id,anchor_id,kind,claimed_at,received_at,payload) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)');
        $statement->execute([$caseId, $anchorId, $kind, (string)($anchor['occurredAt'] ?? ''), gmdate('c'), json_encode($anchor, JSON_THROW_ON_ERROR)]);
        return ['anchorId' => $anchorId, 'receivedAt' => gmdate('c')];
    }

    private function assertServerReceiveTimeAcceptable(array $event): void
    {
        $occurredAt = strtotime((string)($event['occurredAt'] ?? ''));
        if ($occurredAt !== false && $occurredAt > time() + 300) {
            throw new RuntimeException('Claimed event time is after server receipt time; human review required.', 409);
        }
    }

    private function assertLegalTimeNotConflicting(string $caseId, array $event): void
    {
        $type = (string)($event['eventType'] ?? '');
        if ($type !== 'TIMESTAMP_FACT_RECORDED' && $type !== 'TIMESTAMP_FACT_CORRECTED') {
            return;
        }
        $fact = $event['payload']['timestampFact'] ?? null;
        if (!is_array($fact) || !isset($fact['kind'], $fact['utcInstant'])) {
            return;
        }
        $statement = $this->pdo->prepare("SELECT payload FROM events WHERE case_id=? AND payload LIKE ?");
        $statement->execute([$caseId, '%' . str_replace('%', '\\%', (string)$fact['kind']) . '%']);
        foreach ($statement->fetchAll(PDO::FETCH_COLUMN) as $payload) {
            $old = json_decode((string)$payload, true);
            $oldFact = $old['payload']['timestampFact'] ?? null;
            if (is_array($oldFact) && ($oldFact['kind'] ?? null) === $fact['kind'] && ($oldFact['utcInstant'] ?? null) !== $fact['utcInstant']) {
                throw new RuntimeException('Simultaneous legal-time anchor change requires human review.', 409);
            }
        }
    }
}
