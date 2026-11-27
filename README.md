# Café do Bosque Maria's — site com fila de espera e reservas

Site institucional do Café do Bosque Maria's (Nova Odessa, SP), feito por Nick Gomes · Marketing Digital. Nesta versão, a **fila de espera por QR Code** e as **reservas de mesa** funcionam de verdade, com banco de dados e painel para a equipe.

## Como funciona

- **Cliente:** lê o QR Code na entrada, abre `fila-de-espera.html` (página do site) e `fila.html` (destino direto do QR Code), informa nome, WhatsApp e número de pessoas e recebe uma senha. A tela mostra a posição e se atualiza sozinha. Quando a mesa fica pronta, aparece o aviso na tela.
- **Equipe:** abre `painel.html`, entra com usuário e senha e vê a fila e as reservas. Um toque em **Chamar mesa** avisa o cliente na tela dele, e o botão **Avisar no WhatsApp** abre o WhatsApp com a mensagem pronta. É o WhatsApp comum, sem API paga e sem custo por mensagem.
- **Reservas:** o cliente escolhe dia, horário e pessoas em `reservar-mesa.html`. O pedido cai no painel como "Aguardando"; a equipe confirma ou informa que não há vaga e avisa pelo WhatsApp.

## Páginas

`index.html` · `blog.html` (6 artigos em `blog/`) · `historia.html` · `cafe-colonial.html` · `bolos-decorados.html` · `reservar-mesa.html` · `horarios.html` · `fila-de-espera.html` (página do site) e `fila.html` (destino direto do QR Code) · `painel.html` (equipe, sem link no site e fora do Google)

## Tecnologia

HTML, CSS e JavaScript no navegador, mais PHP 8 e MySQL no servidor (pasta `api/`). As tabelas são criadas automaticamente na instalação.

| Arquivo | Função |
|---|---|
| `api/fila.php` | Fila: entrar, acompanhar, sair |
| `api/reservas.php` | Reservas: pedir, acompanhar, cancelar |
| `api/equipe.php` | Painel: login, fila e reservas |
| `api/lib.php` | Banco de dados e funções comuns |
| `api/config.sample.php` | Modelo da configuração (o `config.php` real nunca vai para o Git) |

## Segurança

- Senhas da equipe guardadas com hash (bcrypt); bloqueio após 8 tentativas erradas em 15 minutos.
- O cliente enxerga só a própria senha, por um código aleatório guardado no celular dele.
- Limite de tentativas por IP na fila e nas reservas.
- `api/config.php` (senha do banco) fica só no servidor, fora do Git, e o `.htaccess` bloqueia acesso direto.

## Regras de reserva

Quarta a domingo. Quarta a sexta, das 09:00 às 16:00; sábado, das 08:00 às 16:30; domingo, das 08:00 às 12:00; horários de 30 em 30 minutos. Antecedência mínima de 1 hora, até 45 dias à frente, limite de 40 pessoas por horário (`cap_por_horario`).

## Pendências

Textos entre colchetes (por exemplo, FAQ e foto da Dona Maria) aguardam confirmação do café. As fotos vêm do Instagram e devem ser trocadas pelos originais.
