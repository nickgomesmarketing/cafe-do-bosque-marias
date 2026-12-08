<?php
require __DIR__ . '/lib.php';
$a = $_GET['a'] ?? '';

const LUGARES = 60;      // capacidade total do espaço
const MAX_GRUPO = 30;    // máximo de pessoas por reserva
const ANTECEDENCIA_H = 4;
const FERIADOS = ['2026-12-25', '2027-01-01', '2027-02-16', '2027-03-26', '2027-04-21', '2027-05-01', '2027-05-27',
                  '2027-09-07', '2027-10-12', '2027-11-02', '2027-11-15', '2027-12-25'];
const AREAS = ['' => '', 'salao' => 'Salão interno', 'externa' => 'Área externa, entre as árvores', 'jardim' => 'Jardim'];

/** Serviços com reserva: horário fixo e dias em que existem (w: 0 domingo ... 6 sábado). */
function servicos(): array {
    return [
        'colonial' => ['nome' => 'Café colonial', 'hora' => '08:00', 'dias' => [6, 0], 'feriado' => true],
        'almoco'   => ['nome' => 'Almoço', 'hora' => '12:30', 'dias' => [6], 'feriado' => true],
        'alacarte' => ['nome' => 'Café à la carte', 'hora' => '15:00', 'dias' => [3, 4, 5, 6], 'feriado' => true],
    ];
}
function dia_valido(array $sv, string $data): bool {
    $w = (int)date('w', strtotime($data . ' 12:00:00'));
    return in_array($w, $sv['dias'], true) || ($sv['feriado'] && in_array($data, FERIADOS, true));
}
function ocupados(PDO $pdo, string $data, string $hora): int {
    $q = $pdo->prepare("SELECT COALESCE(SUM(pessoas),0) FROM reservas WHERE data=? AND hora=? AND status IN ('pendente','confirmada')");
    $q->execute([$data, $hora]);
    return (int)$q->fetchColumn();
}
function pub(array $r): array {
    return ['cod' => 'R ' . (100 + (int)$r['id']), 'nome' => $r['nome'], 'pessoas' => (int)$r['pessoas'],
            'adultos' => (int)$r['adultos'], 'criancas' => (int)$r['criancas'], 'servico' => $r['servico'],
            'data' => $r['data'], 'hora' => $r['hora'], 'status' => $r['status']];
}

/** Dias disponíveis (próximos 45 dias) de cada serviço, com os lugares que ainda restam. */
if ($a === 'dias') {
    $pdo = db(); $out = [];
    foreach (servicos() as $k => $sv) {
        $lista = [];
        for ($i = 0; $i <= 45; $i++) {
            $data = date('Y-m-d', strtotime("+$i day"));
            if (!dia_valido($sv, $data)) { continue; }
            $ts = strtotime($data . ' ' . $sv['hora'] . ':00');
            if ($ts < time() + ANTECEDENCIA_H * 3600 || $ts > time() + 45 * 86400) { continue; }
            $lista[] = ['data' => $data, 'vagas' => max(0, LUGARES - ocupados($pdo, $data, $sv['hora'])), 'feriado' => in_array($data, FERIADOS, true)];
        }
        $out[$k] = ['nome' => $sv['nome'], 'hora' => $sv['hora'], 'dias' => $lista];
    }
    responder(['servicos' => $out]);
}

if ($a === 'criar') {
    exigir_post();
    $d = entrada(); robo($d);
    $nome = limpar_nome($d['nome'] ?? '');
    $fone = so_digitos($d['fone'] ?? '');
    $sk = (string)($d['servico'] ?? '');
    $data = (string)($d['data'] ?? '');
    $adultos = (int)($d['adultos'] ?? 0); $criancas = (int)($d['criancas'] ?? 0);
    $area = (string)($d['area'] ?? '');
    $festa = !empty($d['festa']) ? 1 : 0; $mob = !empty($d['mobilidade']) ? 1 : 0;
    $obs = mb_substr(trim(strip_tags((string)($d['obs'] ?? ''))), 0, 300);
    $sv = servicos()[$sk] ?? null;
    if (!$sv) { erro('Escolha o tipo de reserva.'); }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $data)) { erro('Escolha o dia.'); }
    if ($nome === '') { erro('Digite o seu nome.'); }
    if (!fone_valido($fone)) { erro('Digite o seu WhatsApp com DDD, para a equipe confirmar com você.'); }
    if (!array_key_exists($area, AREAS)) { $area = ''; }
    if ($adultos < 1 || $criancas < 0) { erro('Informe pelo menos 1 adulto.'); }
    $pessoas = $adultos + $criancas;
    if ($pessoas > MAX_GRUPO) { erro('Cada reserva comporta até ' . MAX_GRUPO . ' pessoas. Para grupos maiores, fale com a equipe pelo WhatsApp.'); }
    $hora = $sv['hora'];
    $ts = strtotime("$data $hora:00");
    if (!$ts || date('Y-m-d', $ts) !== $data) { erro('Data inválida.'); }
    if (!dia_valido($sv, $data)) { erro($sv['nome'] . ' não tem reserva nesse dia. Escolha uma das datas indicadas.'); }
    if ($ts < time() + ANTECEDENCIA_H * 3600) { erro('Reservas com pelo menos ' . ANTECEDENCIA_H . ' horas de antecedência.'); }
    if ($ts > time() + 45 * 86400) { erro('Reservas abertas para os próximos 45 dias.'); }
    $pdo = db();
    $q = $pdo->prepare("SELECT COUNT(*) FROM reservas WHERE ip=? AND criado>?");
    $q->execute([ip(), time() - 3600]);
    if ((int)$q->fetchColumn() >= 5) { erro('Muitas tentativas. Fale com a equipe pelo WhatsApp.', 429); }
    // limites por telefone: no máximo 3 pedidos ativos e nenhum repetido para o mesmo dia e serviço
    $q = $pdo->prepare("SELECT COUNT(*) FROM reservas WHERE fone=? AND data>=? AND status IN ('pendente','confirmada')");
    $q->execute([$fone, hoje()]);
    if ((int)$q->fetchColumn() >= 3) { erro('Esse WhatsApp já tem pedidos de reserva em andamento. Fale com a equipe para alterar ou incluir outro.', 429); }
    $q = $pdo->prepare("SELECT COUNT(*) FROM reservas WHERE fone=? AND data=? AND servico=? AND status IN ('pendente','confirmada')");
    $q->execute([$fone, $data, $sk]);
    if ((int)$q->fetchColumn() > 0) { erro('Já recebemos um pedido seu para esse dia e esse serviço. A equipe chama você no WhatsApp.', 409); }
    // verificação de lugares e gravação juntas e com exclusividade: duas pessoas ao mesmo tempo não estouram a lotação
    $res = com_trava("res|$data|$hora", function () use ($pdo, $data, $hora, $pessoas, $sv, $nome, $fone, $obs, $sk, $adultos, $criancas, $area, $festa, $mob) {
        if (ocupados($pdo, $data, $hora) + $pessoas > LUGARES) { return ['erro' => 'Esse dia está lotado para ' . $sv['nome'] . '. Escolha outra data ou fale com a equipe.']; }
        $tk = token(); $agora = time();
        $q = $pdo->prepare("INSERT INTO reservas (token,nome,fone,pessoas,data,hora,obs,status,ip,criado,atualizado,servico,adultos,criancas,area,festa,mobilidade) VALUES (?,?,?,?,?,?,?,'pendente',?,?,?,?,?,?,?,?,?)");
        $q->execute([$tk, $nome, $fone, $pessoas, $data, $hora, $obs, ip(), $agora, $agora, $sk, $adultos, $criancas, $area, $festa, $mob]);
        $q = $pdo->prepare("SELECT * FROM reservas WHERE token=?"); $q->execute([$tk]);
        return ['tk' => $tk, 'r' => $q->fetch()];
    });
    if (isset($res['erro'])) { erro($res['erro']); }
    responder(['token' => $res['tk']] + pub($res['r']));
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
