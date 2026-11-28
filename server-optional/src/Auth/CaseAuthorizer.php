<?php
declare(strict_types=1);
namespace Cirn\Auth;
use PDO;
final class CaseAuthorizer{
 public function __construct(private PDO $pdo){}
 public function assertCanRead(string $userId,string $caseId):void{$this->assertion($userId,$caseId,'can_read');}
 public function assertCanAppend(string $userId,string $caseId):void{$this->assertion($userId,$caseId,'can_append');}
 private function assertion(string $userId,string $caseId,string $column):void{
  if(!in_array($column,['can_read','can_append'],true))throw new \LogicException('Invalid permission.');
  $st=$this->pdo->prepare("SELECT $column FROM case_permissions WHERE user_id=? AND case_id=?");$st->execute([$userId,$caseId]);
  if(!$st->fetchColumn())throw new \RuntimeException('Permission denied.',403);
 }
}
