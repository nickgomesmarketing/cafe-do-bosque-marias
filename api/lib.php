<?php
declare(strict_types=1);

// Segurança: nunca mostrar erro técnico ao visitante; registrar só no log do servidor.
ini_set('display_errors', '0'); ini_set('display_startup_errors', '0'); ini_set('log_errors', '1');
error_reporting(E_ALL);
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('X-Robots-Tag: noindex, nofollow');
set_exception_handler(function ($e) { error_log('[cdb] ' . get_class($e) . ': ' . $e->getMessage()); if (!headers_sent()) { http_response_code(500); header('Content-Type: application/json; charset=utf-8'); } echo json_encode(['erro' => 'Algo deu errado. Tente de novo em instantes.']); exit; });

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) { responder(['erro' => 'Servidor ainda não configurado.'], 500); }
$CFG = require $cfgFile;
date_default_timezone_set($CFG['timezone'] ?? 'America/Sao_Paulo');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache'); header('Expires: 0'); header('X-LiteSpeed-Cache-Control: no-cache');

function responder($dados, int $codigo = 200): void {
    if (!headers_sent()) { http_response_code($codigo); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0'); header('Pragma: no-cache'); header('X-LiteSpeed-Cache-Control: no-cache'); }
    echo json_encode($dados, JSON_UNESCAPED_UNICODE);
    exit;
}
function erro(string $msg, int $codigo = 400): void { responder(['erro' => $msg], $codigo); }

function db(): PDO {
    static $pdo = null;
    global $CFG;
    if ($pdo) { return $pdo; }
    try {
        $pdo = new PDO($CFG['db_dsn'], $CFG['db_user'] ?? null, $CFG['db_pass'] ?? null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    } catch (Throwable $e) { erro('Banco de dados indisponível.', 503); }
    $mysql = strpos($CFG['db_dsn'], 'mysql') === 0;
    $pk = $mysql ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $pdo->exec("CREATE TABLE IF NOT EXISTS fila (
        id $pk, dia CHAR(10) NOT NULL, n INT NOT NULL, token CHAR(32) NOT NULL,
        nome VARCHAR(80) NOT NULL, fone VARCHAR(20) NOT NULL DEFAULT '', pessoas INT NOT NULL,
        status VARCHAR(12) NOT NULL DEFAULT 'aguardando', origem VARCHAR(8) NOT NULL DEFAULT 'qr',
        ip VARCHAR(45) NOT NULL DEFAULT '', criado INT NOT NULL, chamado INT NULL, atualizado INT NOT NULL,
        UNIQUE (dia, n), UNIQUE (token))");
    $pdo->exec("CREATE TABLE IF NOT EXISTS reservas (
        id $pk, token CHAR(32) NOT NULL, nome VARCHAR(80) NOT NULL, fone VARCHAR(20) NOT NULL,
        pessoas INT NOT NULL, data CHAR(10) NOT NULL, hora CHAR(5) NOT NULL, obs VARCHAR(300) NOT NULL DEFAULT '',
        status VARCHAR(12) NOT NULL DEFAULT 'pendente', ip VARCHAR(45) NOT NULL DEFAULT '',
        criado INT NOT NULL, atualizado INT NOT NULL, UNIQUE (token))");
    $pdo->exec("CREATE TABLE IF NOT EXISTS config (k VARCHAR(40) PRIMARY KEY, v VARCHAR(100) NOT NULL)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS falhas_login (id $pk, ip VARCHAR(45) NOT NULL, ts INT NOT NULL)");
    // migração v2: previsão de chamada (eta) por senha
    try { $v = $pdo->query("SELECT v FROM config WHERE k='schema_v'")->fetchColumn(); } catch (Throwable $e) { $v = false; }
    if ((int)$v < 2) {
        foreach (["ALTER TABLE fila ADD COLUMN eta INT NULL", "ALTER TABLE fila ADD COLUMN eta_sig VARCHAR(40) NULL"] as $sql) {
            try { $pdo->exec($sql); } catch (Throwable $e) { /* coluna já existe */ }
        }
        $pdo->exec($v === false ? "INSERT INTO config (k,v) VALUES ('schema_v','2')" : "UPDATE config SET v='2' WHERE k='schema_v'");
        $v = 2;
    }
    // migração v3: reservas por serviço (café colonial, almoço, à la carte), crianças, área, comemoração e mobilidade
    if ((int)$v < 3) {
        foreach (["ALTER TABLE reservas ADD COLUMN servico VARCHAR(12) NOT NULL DEFAULT ''",
                  "ALTER TABLE reservas ADD COLUMN adultos INT NOT NULL DEFAULT 0",
                  "ALTER TABLE reservas ADD COLUMN criancas INT NOT NULL DEFAULT 0",
                  "ALTER TABLE reservas ADD COLUMN area VARCHAR(12) NOT NULL DEFAULT ''",
                  "ALTER TABLE reservas ADD COLUMN festa INT NOT NULL DEFAULT 0",
                  "ALTER TABLE reservas ADD COLUMN mobilidade INT NOT NULL DEFAULT 0"] as $sql) {
            try { $pdo->exec($sql); } catch (Throwable $e) { /* coluna já existe */ }
        }
        $pdo->exec("UPDATE config SET v='3' WHERE k='schema_v'");
    }
    higiene($pdo);
    return $pdo;
}

function entrada(): array {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') { return []; }
    $raw = (string)file_get_contents('php://input', false, null, 0, 20001);   // corpo limitado a 20 KB
    if (strlen($raw) > 20000) { erro('Requisição grande demais.', 413); }
    $j = json_decode($raw, true);
    return is_array($j) ? $j : [];
}
function exigir_post(): void {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { erro('Método não permitido.', 405); }
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') { erro('Requisição inválida.', 400); }
}
function ip(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45); }
function limpar_nome($v): string {
    $v = preg_replace('/[\x00-\x1F\x7F]/u', ' ', (string)$v);                 // sem caracteres de controle
    $v = trim(preg_replace('/\s+/u', ' ', strip_tags($v)));
    return mb_substr($v, 0, 80);
}
function so_digitos($v): string { return preg_replace('/\D/', '', (string)$v); }
function fone_valido(string $d): bool {
    if (strlen($d) !== 10 && strlen($d) !== 11) { return false; }
    if (!preg_match('/^[1-9][1-9]/', $d)) { return false; }                  // DDD válido
    if (preg_match('/^(\d)\1+$/', $d)) { return false; }                      // 00000000000, 11111111111...
    return strlen($d) === 10 || $d[2] === '9';                                // celular com 9
}
function fone_fmt(string $d): string {
    if ($d === '') { return ''; }
    if (strlen($d) === 11) { return '(' . substr($d, 0, 2) . ') ' . substr($d, 2, 5) . '-' . substr($d, 7); }
    if (strlen($d) === 10) { return '(' . substr($d, 0, 2) . ') ' . substr($d, 2, 4) . '-' . substr($d, 6); }
    return $d;
}
// Registro de auditoria (quem fez o quê). Nunca grava senha nem token.
function auditar(string $usuario, string $acao, string $detalhe = ''): void {
    try {
        $pdo = db();
        $mysql = strpos($GLOBALS['CFG']['db_dsn'], 'mysql') === 0;
        $pk = $mysql ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
        $pdo->exec("CREATE TABLE IF NOT EXISTS auditoria (id $pk, ts INT NOT NULL, usuario VARCHAR(40) NOT NULL, acao VARCHAR(40) NOT NULL, detalhe VARCHAR(200) NOT NULL DEFAULT '', ip VARCHAR(45) NOT NULL DEFAULT '')");
        $pdo->prepare("INSERT INTO auditoria (ts, usuario, acao, detalhe, ip) VALUES (?,?,?,?,?)")->execute([time(), substr($usuario, 0, 40), substr($acao, 0, 40), substr($detalhe, 0, 200), ip()]);
        $pdo->prepare("DELETE FROM auditoria WHERE ts<?")->execute([time() - 400 * 86400]);
    } catch (Throwable $e) { error_log('[cdb] auditoria: ' . $e->getMessage()); }
}
/** Executa $fn com exclusividade (evita duas reservas ao mesmo tempo estourarem a lotação). */
function com_trava(string $chave, callable $fn) {
    $pdo = db();
    if (strpos($GLOBALS['CFG']['db_dsn'], 'mysql') === 0) {
        $nome = 'cdb_' . substr(md5($chave), 0, 24);
        $q = $pdo->prepare('SELECT GET_LOCK(?, 5)'); $q->execute([$nome]);
        if ((int)$q->fetchColumn() !== 1) { erro('Muitos pedidos ao mesmo tempo. Tente de novo em instantes.', 503); }
        try { return $fn(); } finally { $pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$nome]); }
    }
    $pdo->exec('BEGIN IMMEDIATE');
    try { $r = $fn(); $pdo->exec('COMMIT'); return $r; } catch (Throwable $e) { $pdo->exec('ROLLBACK'); throw $e; }
}
/** Higiene de dados pessoais (LGPD): fila apagada após 30 dias, reservas após 180 dias. Roda no máximo 1x por dia. */
function higiene(PDO $pdo): void {
    try {
        $q = $pdo->prepare("SELECT v FROM config WHERE k='higiene_dia'"); $q->execute(); $v = $q->fetchColumn();
        if ($v === hoje()) { return; }
        $pdo->prepare("DELETE FROM fila WHERE dia<?")->execute([date('Y-m-d', time() - 30 * 86400)]);
        $pdo->prepare("DELETE FROM reservas WHERE data<?")->execute([date('Y-m-d', time() - 180 * 86400)]);
        $pdo->prepare("DELETE FROM falhas_login WHERE ts<?")->execute([time() - 86400]);
        if ($v === false) { $pdo->prepare("INSERT INTO config (k,v) VALUES ('higiene_dia',?)")->execute([hoje()]); }
        else { $pdo->prepare("UPDATE config SET v=? WHERE k='higiene_dia'")->execute([hoje()]); }
    } catch (Throwable $e) { error_log('[cdb] higiene: ' . $e->getMessage()); }
}
function robo(array $d): void { if (trim((string)($d['site'] ?? '')) !== '') { erro('Requisição inválida.', 400); } }
function token(): string { return bin2hex(random_bytes(16)); }
function hoje(): string { return date('Y-m-d'); }

function sessao(): void {
    if (session_status() === PHP_SESSION_ACTIVE) { return; }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    session_name('cdb_equipe');
    session_start();
}
function equipe_logada(): bool {
    sessao();
    if (empty($_SESSION['equipe']) || $_SESSION['equipe'] <= time() - 12 * 3600) { return false; }          // máx. 12 h por login
    if (time() - (int)($_SESSION['ult'] ?? 0) > 3 * 3600) { $_SESSION = []; return false; }                // sai após 3 h parado
    $_SESSION['ult'] = time();
    return true;
}
function exigir_equipe(): void { if (!equipe_logada()) { erro('Faça login para continuar.', 401); } }

function cfg_get(string $k, int $padrao): int {
    $q = db()->prepare("SELECT v FROM config WHERE k=?"); $q->execute([$k]);
    $v = $q->fetchColumn();
    return $v === false ? $padrao : (int)$v;
}
function cfg_set(string $k, int $v): void {
    $q = db()->prepare("SELECT COUNT(*) FROM config WHERE k=?"); $q->execute([$k]);
    if ((int)$q->fetchColumn() > 0) { db()->prepare("UPDATE config SET v=? WHERE k=?")->execute([(string)$v, $k]); }
    else { db()->prepare("INSERT INTO config (k,v) VALUES (?,?)")->execute([$k, (string)$v]); }
}
/** Espera (min) para quem está na posição $pos (1 = próximo da fila): base + (pos-1)*passo, arredondada para cima de 5 em 5. */
function espera_para(int $pos): int {
    $base = cfg_get('espera_base', 10); $passo = cfg_get('espera_passo', 5);
    $m = $base + max(0, $pos - 1) * $passo;
    return (int)(ceil($m / 5) * 5);
}

/** Previsão de chamada (timestamp) da senha, refeita só quando a posição ou a regra de espera mudam. */
function eta_para(array $r, int $pos): int {
    $sig = $pos . '|' . cfg_get('espera_base', 10) . '|' . cfg_get('espera_passo', 5);
    $eta = ($r['eta'] ?? null) === null ? null : (int)$r['eta'];
    if ($eta === null || ($r['eta_sig'] ?? '') !== $sig) {
        $eta = time() + espera_para($pos) * 60;
        db()->prepare("UPDATE fila SET eta=?, eta_sig=? WHERE id=?")->execute([$eta, $sig, $r['id']]);
    }
    return $eta;
}
