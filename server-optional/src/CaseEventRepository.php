<?php
declare(strict_types=1);
namespace Cirn;
use PDO;
final class CaseEventRepository{
 public function __construct(private PDO $pdo){}
 public function append(string $caseId,array $event,int $expectedRevision,string $idempotencyKey):array{
  $this->pdo->beginTransaction();
  $st=$this->pdo->prepare('SELECT event_id FROM events WHERE case_id=? AND idempotency_key=?');$st->execute([$caseId,$idempotencyKey]);
  if($existing=$st->fetchColumn()){$this->pdo->commit();return ['duplicate'=>true,'eventId'=>$existing];}
  $st=$this->pdo->prepare('SELECT revision FROM revisions WHERE case_id=? FOR UPDATE');$st->execute([$caseId]);$revision=(int)$st->fetchColumn();
  if($revision!==$expectedRevision){$this->pdo->rollBack();throw new \RuntimeException('Revision conflict.',409);}
  $eventId=(string)($event['id']??'');if($eventId==='')throw new \InvalidArgumentException('Event id required.');
  $st=$this->pdo->prepare('INSERT INTO events(case_id,event_id,sequence,expected_revision,idempotency_key,payload,created_at)VALUES(?,?,?,?,?,?,?)');
  $st->execute([$caseId,$eventId,(int)$event['sequence'],$expectedRevision,$idempotencyKey,json_encode($event),gmdate('c')]);
  $this->pdo->prepare('UPDATE revisions SET revision=revision+1 WHERE case_id=?')->execute([$caseId]);$this->pdo->commit();
  return ['duplicate'=>false,'eventId'=>$eventId,'revision'=>$revision+1];
 }
 public function changes(string $caseId,?string $cursor,int $limit):array{
  $limit=max(1,min(200,$limit));$after=$cursor===null?-1:(int)$cursor;
  $st=$this->pdo->prepare('SELECT sequence,payload FROM events WHERE case_id=? AND sequence>? ORDER BY sequence LIMIT ?');$st->bindValue(1,$caseId);$st->bindValue(2,$after,PDO::PARAM_INT);$st->bindValue(3,$limit,PDO::PARAM_INT);$st->execute();
  $rows=$st->fetchAll(PDO::FETCH_ASSOC);return ['events'=>array_map(fn($r)=>json_decode((string)$r['payload'],true),$rows),'nextCursor'=>$rows?(string)end($rows)['sequence']:$cursor];
 }
}
