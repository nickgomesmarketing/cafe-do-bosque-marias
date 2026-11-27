# Café do Bosque Maria's — protótipo do site (V1)

Protótipo navegável do site institucional do Café do Bosque Maria's (Nova Odessa, SP), feito por Nick Gomes · Marketing Digital.

É um site estático: HTML, CSS e JavaScript, sem build e sem dependências. As fontes (Cormorant Garamond, Mulish e Great Vibes) vêm do Google Fonts.

## Páginas

| Arquivo | Página |
|---|---|
| `index.html` | Início |
| `historia.html` | Nossa história |
| `cafe-colonial.html` | Café colonial |
| `bolos-decorados.html` | Bolos decorados (galeria com ampliação) |
| `reservar-mesa.html` | Reservar mesa, com confirmação pelo WhatsApp e painel da equipe |
| `horarios.html` | Horários e como chegar |
| `fila-de-espera.html` | Fila de espera por QR Code, com painel da recepção |

O assistente virtual **Bosquinho** aparece no canto de todas as páginas.

## Como ver

Abra `index.html` no navegador, ou rode um servidor local na pasta:

```
python3 -m http.server 8000
```

e acesse http://localhost:8000.

## Para publicar em hospedagem

Envie todo o conteúdo da pasta (incluindo `img/` e `dc-lite.js`) para a pasta pública do domínio, por exemplo `public_html`. Não precisa de PHP nem de banco de dados nesta versão.

## O que é demonstração

- **Reserva de mesa e fila de espera:** funcionam só na tela, com dados de exemplo. Nada é enviado nem guardado, e tudo volta ao início ao recarregar a página. A versão real precisa de um pequeno sistema com banco de dados na hospedagem (PHP e MySQL, por exemplo).
- **Mensagens de WhatsApp:** os textos aparecem como prévia. Na versão real, o WhatsApp do café abre com a mensagem pronta e a atendente só toca em enviar, sem custo por mensagem.
- **QR Code:** ilustrativo. Será gerado com o endereço final da página da fila.
- **Trechos marcados com colchetes** (por exemplo, a foto da Dona Maria e as respostas do FAQ) aguardam confirmação do café.
- **Fotos:** vêm do Instagram do café e estão em baixa resolução. Devem ser trocadas pelos originais.

## Como funciona o código

As páginas usam um mini motor de templates (`dc-lite.js`) que interpreta `<sc-if>`, `<sc-for>` e `{{valores}}` e atualiza a tela quando o estado muda. Cada página tem a sua lógica em um bloco `<script>` no fim do arquivo.
