<?php
// Instalador de uso único. Grava api/config.php no servidor e se apaga em seguida.
// Só funciona com o token de instalação (guardado aqui apenas como hash).
const INSTALL_HASH = 'acba7ecf846b16c9301b7bc8cd1b68f42e0c1232a2c8687a8c9c07a8283b29a2';
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
$cfg = __DIR__ . '/config.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    header('Content-Type: application/json; charset=utf-8');
    $d = json_decode((string)file_get_contents('php://input'), true);
    $falha = function ($m, $c = 400) { http_response_code($c); echo json_encode(['erro' => $m]); exit; };
    if (!is_array($d)) { $falha('Requisição inválida.'); }
    if (is_file($cfg)) { $falha('Já instalado.', 409); }
    if (!hash_equals(INSTALL_HASH, hash('sha256', (string)($d['t'] ?? '')))) { usleep(800000); $falha('Token inválido.', 403); }
    $db = $d['db'] ?? [];
    $us = $d['usuarios'] ?? [];
    if (!is_array($us) || !$us) { $falha('Informe ao menos um usuário.'); }
    $equipe = [];
    foreach ($us as $u => $s) {
        $u = strtolower(preg_replace('/[^a-z0-9._-]/i', '', (string)$u));
        if ($u === '' || strlen((string)$s) < 8) { $falha('Usuário ou senha inválidos (mínimo 8 caracteres).'); }
        $equipe[$u] = password_hash((string)$s, PASSWORD_DEFAULT);
    }
    $dsn = 'mysql:host=127.0.0.1;port=3306;dbname=' . preg_replace('/[^A-Za-z0-9_]/', '', (string)($db['name'] ?? '')) . ';charset=utf8mb4';
    try { new PDO($dsn, (string)($db['user'] ?? ''), (string)($db['pass'] ?? ''), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]); }
    catch (Throwable $e) { $falha('Não consegui conectar ao banco de dados. Confira nome, usuário e senha.'); }
    $conf = "<?php\nreturn " . var_export([
        'db_dsn' => $dsn, 'db_user' => (string)$db['user'], 'db_pass' => (string)$db['pass'],
        'equipe' => $equipe, 'timezone' => 'America/Sao_Paulo', 'min_por_grupo' => 5, 'cap_por_horario' => 40,
    ], true) . ";\n";
    if (file_put_contents($cfg, $conf, LOCK_EX) === false) { $falha('Não consegui gravar a configuração.', 500); }
    @chmod($cfg, 0640);
    // cria as tabelas
    ob_start(); $_SERVER['REQUEST_METHOD'] = 'GET'; require __DIR__ . '/lib.php'; db(); ob_end_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => true, 'usuarios' => array_keys($equipe)]);
    @unlink(__FILE__);
    exit;
}
if (is_file($cfg)) { http_response_code(410); echo '<p>Sistema já instalado.</p>'; @unlink(__FILE__); exit; }
?><!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Instalação</title>
<style>body{font-family:system-ui,sans-serif;background:#FBF7EE;color:#2B2118;max-width:480px;margin:10vh auto;padding:0 20px;text-align:center}button{min-height:52px;border:0;border-radius:999px;background:#3F5A2E;color:#fff;font-size:17px;font-weight:700;padding:0 28px;cursor:pointer}#m{margin-top:18px;font-weight:700}</style></head><body>
<h1>Café do Bosque Maria's</h1><p>Instalação do sistema de fila e reservas.</p><button id="b">Concluir instalação</button><p id="m"></p>
<script>
var m=document.getElementById('m');
document.getElementById('b').onclick=function(){
  var d;try{d=JSON.parse(atob(location.hash.slice(1)));}catch(e){m.textContent='Use o link completo que você recebeu.';return;}
  m.textContent='Instalando…';
  fetch('instalar.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json();}).then(function(j){
    if(j.ok){m.textContent='Pronto! Sistema instalado. Acesse /painel.html com o seu usuário e senha.';history.replaceState(null,'','instalar.php');}else{m.textContent=j.erro||'Erro.';}
  }).catch(function(){m.textContent='Erro de conexão.';});
};
</script></body></html>
