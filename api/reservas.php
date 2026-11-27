<?php
require __DIR__ . '/lib.php';
$a = $_GET['a'] ?? '';

function horas_do_dia(int $w): array {
    $ini = ($w === 6 || $w === 0) ? 480 : 540;
    $fim = $w === 0 ? 720 : ($w === 6 ? 990 : 960);
    $h = [];
    for ($m = $ini; $m <= $fim; $m += 30) { $h[] = sprintf('%02d:%02d', intdiv($m, 60), $m % 60); }
    return $h;
}
function pub(array $r): array {
    return ['cod' => 'R ' . (100 + (int)$r['id']), 'nome' => $r['nome'], 'pessoas' => (int)$r['pessoas'],
            'data' => $r['data'], 'hora' => $r['hora'], 'status' => $r['status']];
}

if ($a === 'criar') {
    exigir_post();
    $d = entrada();
    $nome = limpar_nome($d['nome'] ?? '');
    $fone = so_digitos($d['fone'] ?? '');
    $pessoas = (int)($d['pessoas'] ?? 0);
    $data = (string)($d['data'] ?? ''); $hora = (string)($d['hora'] ?? '');
    $obs = mb_substr(trim(strip_tags((string)($d['obs'] ?? ''))), 0, 300);
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $data) || !preg_match('/^\d{2}:\d{2}$/', $hora)) { erro('Escolha o dia e o horário.'); }
    if ($nome === '') { erro('Digite o seu nome.'); }
    if (!fone_valido($fone)) { erro('Digite o seu WhatsApp com DDD, para a equipe confirmar com você.'); }
    if ($pessoas < 1 || $pessoas > 30) { erro('Informe de 1 a 30 pessoas.'); }
    $ts = strtotime("$data $hora:00");
    if (!$ts || date('Y-m-d', $ts) !== $data) { erro('Data inválida.'); }
    $w = (int)date('w', $ts);
    if (!in_array($hora, horas_do_dia($w), true)) { erro('Atendemos de quarta a domingo, nos horários indicados.'); }
    if ($ts < time() + 3600) { erro('Escolha um horário com pelo menos 1 hora de antecedência.'); }
    if ($ts > time() + 45 * 86400) { erro('Reservas abertas para os próximos 45 dias.'); }
    $pdo = db();
    $q = $pdo->prepare("SELECT COUNT(*) FROM reservas WHERE ip=? AND criado>?");
    $q->execute([ip(), time() - 3600]);
    if ((int)$q->fetchColumn() >= 5) { erro('Muitas tentativas. Fale com a equipe pelo WhatsApp.', 429); }
    $cap = (int)($CFG['cap_por_horario'] ?? 40);
    $q = $pdo->prepare("SELECT COALESCE(SUM(pessoas),0) FROM reservas WHERE data=? AND hora=? AND status IN ('pendente','confirmada')");
    $q->execute([$data, $hora]);
    if ((int)$q->fetchColumn() + $pessoas > $cap) { erro('Esse horário está lotado. Escolha outro ou fale com a equipe.'); }
    $tk = token(); $agora = time();
    $q = $pdo->prepare("INSERT INTO reservas (token,nome,fone,pessoas,data,hora,obs,status,ip,criado,atualizado) VALUES (?,?,?,?,?,?,?,'pendente',?,?,?)");
    $q->execute([$tk, $nome, $fone, $pessoas, $data, $hora, $obs, ip(), $agora, $agora]);
    $id = (int)$pdo->lastInsertId();
    $q = $pdo->prepare("SELECT * FROM reservas WHERE id=?"); $q->execute([$id]);
    responder(['token' => $tk] + pub($q->fetch()));
}

if ($a === 'meu') {
    $tk = (string)($_GET['token'] ?? '');
    if (!preg_match('/^[a-f0-9]{32}$/', $tk)) { erro('Reserva não encontrada.', 404); }
    $q = db()->prepare("SELECT * FROM reservas WHERE token=?"); $q->execute([$tk]);
    $r = $q->fetch();
    if (!$r) { erro('Reserva não encontrada.', 404); }
    responder(pub($r));
}

if ($a === 'cancelar') {
    exigir_post();
    $tk = (string)(entrada()['token'] ?? '');
    if (!preg_match('/^[a-f0-9]{32}$/', $tk)) { erro('Reserva não encontrada.', 404); }
    $q = db()->prepare("UPDATE reservas SET status='cancelada', atualizado=? WHERE token=? AND status IN ('pendente','confirmada')");
    $q->execute([time(), $tk]);
    responder(['ok' => true]);
}
erro('Ação desconhecida.', 404);
