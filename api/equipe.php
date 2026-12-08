<?php
require __DIR__ . '/lib.php';
$a = $_GET['a'] ?? '';
$min = (int)($CFG['min_por_grupo'] ?? 5);

if ($a === 'login') {
    exigir_post();
    $pdo = db();
    $pdo->prepare("DELETE FROM falhas_login WHERE ts<?")->execute([time() - 900]);
    $q = $pdo->prepare("SELECT COUNT(*) FROM falhas_login WHERE ip=?"); $q->execute([ip()]);
    if ((int)$q->fetchColumn() >= 8) { erro('Muitas tentativas. Aguarde 15 minutos.', 429); }
    if ((int)$pdo->query("SELECT COUNT(*) FROM falhas_login")->fetchColumn() >= 120) { erro('Muitas tentativas. Aguarde alguns minutos.', 429); }   // trava global contra ataque distribuído
    $d = entrada();
    $senha = (string)($d['senha'] ?? '');
    $user = strtolower(trim((string)($d['usuario'] ?? '')));
    $hash = $CFG['equipe'][$user] ?? '$2y$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi';
    if (!password_verify($senha, $hash)) {
        $pdo->prepare("INSERT INTO falhas_login (ip, ts) VALUES (?,?)")->execute([ip(), time()]);
        auditar($user ?: '?', 'login_falhou');
        usleep(700000);
        erro('Usuário ou senha incorretos.', 401);
    }
    sessao(); session_regenerate_id(true); $_SESSION['equipe'] = time(); $_SESSION['ult'] = time(); $_SESSION['usuario'] = $user;
    auditar($user, 'login');
    responder(['ok' => true]);
}
if ($a === 'logout') { exigir_post(); sessao(); auditar((string)($_SESSION['usuario'] ?? '?'), 'logout'); $_SESSION = []; session_destroy(); responder(['ok' => true]); }
if ($a === 'eu') { $l = equipe_logada(); responder(['logada' => $l, 'usuario' => $l ? ($_SESSION['usuario'] ?? '') : '']); }

exigir_equipe();
$pdo = db();

function media_real(): ?int {
    $q = db()->prepare("SELECT chamado - criado FROM fila WHERE dia=? AND chamado IS NOT NULL ORDER BY chamado DESC LIMIT 8");
    $q->execute([hoje()]);
    $v = array_map('intval', $q->fetchAll(PDO::FETCH_COLUMN));
    return count($v) >= 2 ? (int)round(array_sum($v) / count($v) / 60) : null;
}
if ($a === 'espera_salvar') {
    exigir_post();
    $d = entrada(); $b = (int)($d['base'] ?? -1); $p = (int)($d['passo'] ?? -1);
    if ($b < 0 || $b > 240 || $p < 0 || $p > 60) { erro('Informe a espera de 0 a 240 min e o acréscimo de 0 a 60 min.'); }
    cfg_set('espera_base', $b); cfg_set('espera_passo', $p); auditar((string)($_SESSION['usuario'] ?? '?'), 'espera_salvar', "base $b passo $p");
    responder(['ok' => true]);
}
if ($a === 'fila') {
    $q = $pdo->prepare("SELECT * FROM fila WHERE dia=? AND status IN ('aguardando','chamado') ORDER BY id");
    $q->execute([hoje()]);
    $agora = time(); $out = []; $g = 0; $p = 0;
    foreach ($q->fetchAll() as $r) {
        $atraso = 0;
        if ($r['status'] === 'aguardando') { $g++; $p += (int)$r['pessoas']; $atraso = max(0, $agora - eta_para($r, $g)); }
        $out[] = ['id' => (int)$r['id'], 'senha' => 'M ' . $r['n'], 'nome' => $r['nome'], 'fone' => $r['fone'],
                  'pessoas' => (int)$r['pessoas'], 'status' => $r['status'], 'origem' => $r['origem'],
                  'min' => max(0, intdiv($agora - (int)$r['criado'], 60)),
                  'atraso' => intdiv($atraso, 60)];
    }
    $q = $pdo->prepare("SELECT status, COUNT(*) c FROM fila WHERE dia=? GROUP BY status"); $q->execute([hoje()]);
    $tot = []; foreach ($q->fetchAll() as $r) { $tot[$r['status']] = (int)$r['c']; }
    responder(['itens' => $out, 'grupos' => $g, 'pessoas' => $p, 'espera' => espera_para($g + 1), 'hoje' => $tot,
                'espera_base' => cfg_get('espera_base', 10), 'espera_passo' => cfg_get('espera_passo', 5), 'media_real' => media_real()]);
}
if (in_array($a, ['fila_chamar', 'fila_sentou', 'fila_naoveio'], true)) {
    exigir_post();
    $id = (int)(entrada()['id'] ?? 0);
    $novo = ['fila_chamar' => 'chamado', 'fila_sentou' => 'sentou', 'fila_naoveio' => 'naoveio'][$a];
    $de = ['fila_chamar' => ['aguardando'], 'fila_sentou' => ['aguardando', 'chamado'], 'fila_naoveio' => ['aguardando', 'chamado']][$a];
    $agora = time();
    $ph = implode(',', array_fill(0, count($de), '?'));
    $q = $pdo->prepare("UPDATE fila SET status=?, atualizado=?, chamado=CASE WHEN ?='chamado' THEN ? ELSE chamado END WHERE id=? AND dia=? AND status IN ($ph)");
    $q->execute(array_merge([$novo, $agora, $novo, $agora, $id, hoje()], $de));
    if ($q->rowCount() < 1) { erro('Essa senha já foi atualizada. A tela vai recarregar.', 409); }
    auditar((string)($_SESSION['usuario'] ?? '?'), $a, 'fila #' . $id);
    responder(['ok' => true]);
}
if ($a === 'fila_add') {
    exigir_post();
    $d = entrada();
    $nome = limpar_nome($d['nome'] ?? ''); $pessoas = (int)($d['pessoas'] ?? 0); $fone = so_digitos($d['fone'] ?? '');
    if ($nome === '' || $pessoas < 1 || $pessoas > 20) { erro('Informe o nome e de 1 a 20 pessoas.'); }
    if ($fone !== '' && !fone_valido($fone)) { erro('WhatsApp inválido. Deixe em branco se não tiver.'); }
    for ($t = 0; $t < 5; $t++) {
        try {
            $q = $pdo->prepare("SELECT COALESCE(MAX(n),0)+1 FROM fila WHERE dia=?"); $q->execute([hoje()]);
            $n = (int)$q->fetchColumn(); $agora = time();
            $pdo->prepare("INSERT INTO fila (dia,n,token,nome,fone,pessoas,status,origem,ip,criado,atualizado) VALUES (?,?,?,?,?,?,'aguardando','balcao','',?,?)")
                ->execute([hoje(), $n, token(), $nome, $fone, $pessoas, $agora, $agora]);
            responder(['ok' => true, 'senha' => 'M ' . $n]);
        } catch (PDOException $e) { continue; }
    }
    erro('Não foi possível adicionar.', 500);
}

if ($a === 'reservas') {
    $q = $pdo->prepare("SELECT * FROM reservas WHERE data>=? ORDER BY data, hora, id");
    $q->execute([date('Y-m-d', time() - 86400)]);
    $out = [];
    foreach ($q->fetchAll() as $r) {
        $out[] = ['id' => (int)$r['id'], 'cod' => 'R ' . (100 + (int)$r['id']), 'nome' => $r['nome'], 'fone' => $r['fone'],
                  'pessoas' => (int)$r['pessoas'], 'adultos' => (int)$r['adultos'], 'criancas' => (int)$r['criancas'], 'servico' => $r['servico'],
                  'area' => $r['area'], 'festa' => (int)$r['festa'], 'mobilidade' => (int)$r['mobilidade'],
                  'data' => $r['data'], 'hora' => $r['hora'], 'obs' => $r['obs'], 'status' => $r['status']];
    }
    responder(['itens' => $out]);
}
if (in_array($a, ['res_confirmar', 'res_cancelar'], true)) {
    exigir_post();
    $id = (int)(entrada()['id'] ?? 0);
    $novo = ['res_confirmar' => 'confirmada', 'res_cancelar' => 'cancelada'][$a];
    $de = $a === 'res_confirmar' ? ['pendente'] : ['pendente', 'confirmada'];
    $ph = implode(',', array_fill(0, count($de), '?'));
    $q = $pdo->prepare("UPDATE reservas SET status=?, atualizado=? WHERE id=? AND status IN ($ph)");
    $q->execute(array_merge([$novo, time(), $id], $de));
    if ($q->rowCount() < 1) { erro('Essa reserva já foi atualizada. A tela vai recarregar.', 409); }
    auditar((string)($_SESSION['usuario'] ?? '?'), $a, 'reserva #' . $id);
    responder(['ok' => true]);
}
erro('Ação desconhecida.', 404);
