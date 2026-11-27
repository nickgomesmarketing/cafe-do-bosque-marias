<?php
// Copie para config.php (fora do Git) e preencha. Nunca publique o config.php.
return [
    'db_dsn'  => 'mysql:host=127.0.0.1;port=3306;dbname=NOME_DO_BANCO;charset=utf8mb4',
    'db_user' => 'USUARIO_DO_BANCO',
    'db_pass' => 'SENHA_DO_BANCO',
    // usuários do painel: 'login' => hash. Gere o hash com: php -r "echo password_hash('SENHA', PASSWORD_DEFAULT);"
    'equipe' => ['gabi' => '', 'recepcao' => ''],
    'timezone' => 'America/Sao_Paulo',
    'min_por_grupo' => 5,       // minutos de espera estimados por grupo na frente
    'cap_por_horario' => 40,    // pessoas por horário de reserva
];
