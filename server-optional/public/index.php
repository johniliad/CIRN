<?php
declare(strict_types=1);
require __DIR__.'/../vendor/autoload.php';
use Slim\Factory\AppFactory;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
$app=AppFactory::create();
$app->addErrorMiddleware(false,false,false);
$app->get('/api/v1/health',fn(Request $r,Response $x)=>$x->withHeader('Content-Type','application/json')->write(json_encode(['status'=>'ok'])));
$app->get('/api/v1/capabilities',fn(Request $r,Response $x)=>$x->withHeader('Content-Type','application/json')->write(json_encode(['sync'=>true,'localRequired'=>true])));
$app->post('/api/v1/cases',function(Request $r,Response $x){$x->getBody()->write(json_encode(['error'=>'not_configured']));return $x->withStatus(501)->withHeader('Content-Type','application/json');});
$app->get('/api/v1/cases/{id}/changes',function(Request $r,Response $x){$x->getBody()->write(json_encode(['error'=>'not_configured']));return $x->withStatus(501)->withHeader('Content-Type','application/json');});
$app->post('/api/v1/cases/{id}/events',function(Request $r,Response $x){$x->getBody()->write(json_encode(['error'=>'not_configured']));return $x->withStatus(501)->withHeader('Content-Type','application/json');});
$app->post('/api/v1/cases/{id}/anchors',function(Request $r,Response $x){$x->getBody()->write(json_encode(['error'=>'not_configured']));return $x->withStatus(501)->withHeader('Content-Type','application/json');});
$app->run();
