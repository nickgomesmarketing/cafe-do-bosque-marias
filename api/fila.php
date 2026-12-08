<?php
require __DIR__ . '/lib.php';
$a = $_GET['a'] ?? '';
$min = (int)($CFG['min_por_grupo'] ?? 5);

function ticket_publico(array $r, int $min): array {
    $pdo = db();
    $pos = 0; $nF = 0; $faltam = 0; $atraso = 0;
    $agora = time();
    if ($r['status'] === 'aguardando') {
        $q = $pdo->prepare("SELECT COUNT(*) FROM fila WHERE dia=? AND status='aguardando' AND id<?");
        $q->execute([$r['dia'], $r['id']]);
        $nF = (int)$q->fetchColumn();
        $pos = $nF + 1;
        $eta = eta_para($r, $pos);
        $faltam = max(0, $eta - $agora);
        $atraso = max(0, $agora - $eta);
    }
    return ['senha' => 'M ' . $r['n'], 'nome' => $r['nome'], 'pessoas' => (int)$r['pessoas'], 'status' => $r['status'],
            'posicao' => $pos, 'aFrente' => $nF, 'espera' => (int)ceil($faltam / 60), 'faltamSeg' => $faltam, 'atrasoSeg' => $atraso,
            'hoje' => $r['dia'] === hoje()];
}

if ($a === 'resumo') {
    $q = db()->prepare("SELECT COUNT(*) c, COALESCE(SUM(pessoas),0) p FROM fila WHERE dia=? AND status='aguardando'");
    $q->execute([hoje()]);
    $r = $q->fetch();
    responder(['grupos' => (int)$r['c'], 'pessoas' => (int)$r['p'], 'espera' => espera_para((int)$r['c'] + 1)]);
}

if ($a === 'entrar') {
    exigir_post();
    $d = entrada(); robo($d);
    $nome = limpar_nome($d['nome'] ?? '');
    $fone = so_digitos($d['fone'] ?? '');
    $pessoas = (int)($d['pessoas'] ?? 0);
    if ($nome === '') { erro('Digite seu nome para entrar na fila.'); }
    if (!fone_valido($fone)) { erro('Digite o seu WhatsApp com DDD, para a gente chamar você.'); }
    if ($pessoas < 1 || $pessoas > 20) { erro('Informe de 1 a 20 pessoas.'); }
    $pdo = db();
    $q = $pdo->prepare("SELECT COUNT(*) FROM fila WHERE ip=? AND criado>?");
    $q->execute([ip(), time() - 600]);
    if ((int)$q->fetchColumn() >= 6) { erro('Muitas tentativas. Procure a recepção.', 429); }
    // evita duplicidade: mesmo telefone já aguardando hoje
    $q = $pdo->prepare("SELECT * FROM fila WHERE dia=? AND fone=? AND status IN ('aguardando','chamado') ORDER BY id DESC LIMIT 1");
    $q->execute([hoje(), $fone]);
    $dup = $q->fetch();
    if ($dup) {
        // só devolve a senha existente para quem a criou (mesmo aparelho/rede); senão, ninguém pega a senha de outra pessoa pelo telefone
        if (hash_equals((string)$dup['ip'], ip())) { responder(['token' => $dup['token']] + ticket_publico($dup, $min)); }
        erro('Já existe uma senha ativa para esse WhatsApp. Procure a recepção.', 409);
    }
    for ($t = 0; $t < 5; $t++) {
        try {
            $q = $pdo->prepare("SELECT COALESCE(MAX(n),0)+1 FROM fila WHERE dia=?");
            $q->execute([hoje()]);
            $n = (int)$q->fetchColumn();
            $tk = token(); $agora = time();
            $q = $pdo->prepare("INSERT INTO fila (dia,n,token,nome,fone,pessoas,status,origem,ip,criado,atualizado) VALUES (?,?,?,?,?,?,'aguardando','qr',?,?,?)");
            $q->execute([hoje(), $n, $tk, $nome, $fone, $pessoas, ip(), $agora, $agora]);
            $id = (int)$pdo->lastInsertId();
            $q = $pdo->prepare("SELECT * FROM fila WHERE id=?"); $q->execute([$id]);
            responder(['token' => $tk] + ticket_publico($q->fetch(), $min));
        } catch (PDOException $e) { continue; }
    }
    erro('Não foi possível entrar na fila agora. Procure a recepção.', 500);
}

if ($a === 'meu') {
    $tk = (string)($_GET['token'] ?? '');
    if (!preg_match('/^[a-f0-9]{32}$/', $tk)) { erro('Senha não encontrada.', 404); }
    $q = db()->prepare("SELECT * FROM fila WHERE token=?"); $q->execute([$tk]);
    $r = $q->fetch();
    if (!$r) { erro('Senha não encontrada.', 404); }
    responder(ticket_publico($r, $min));
}

if ($a === 'sair') {
    exigir_post();
    $tk = (string)(entrada()['token'] ?? '');
    if (!preg_match('/^[a-f0-9]{32}$/', $tk)) { erro('Senha não encontrada.', 404); }
    $q = db()->prepare("UPDATE fila SET status='saiu', atualizado=? WHERE token=? AND status IN ('aguardando','chamado')");
    $q->execute([time(), $tk]);
    responder(['ok' => true]);
}
erro('Ação desconhecida.', 404);
