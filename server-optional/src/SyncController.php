<?php
declare(strict_types=1);
namespace Cirn;
use Psr\Http\Message\ResponseInterface;use Psr\Http\Message\ServerRequestInterface;
final class SyncController{
 public function __construct(private CaseEventRepository $repository){}
 public function createCase(ServerRequestInterface $request):ResponseInterface{return $this->unsupported();}
 public function getChanges(ServerRequestInterface $request):ResponseInterface{return $this->unsupported();}
 public function appendEvents(ServerRequestInterface $request):ResponseInterface{return $this->unsupported();}
 private function unsupported():ResponseInterface{$r=new \Slim\Psr7\Response(501);$r->getBody()->write(json_encode(['error'=>'server persistence not configured']));return $r->withHeader('Content-Type','application/json');}
}
