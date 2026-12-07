---
name: prospeccao-local
description: Encontra negócios locais que já provaram que são bons (muitas avaliações no Google) mas ainda têm presença fraca na internet (sem site, só Instagram ou WhatsApp, ou página gratuita) e prepara uma mensagem de WhatsApp personalizada para cada um. Use quando a pessoa pedir para prospectar, achar clientes, buscar empresas ou montar uma lista de leads de um ramo numa cidade, por exemplo "prospectar oficinas mecânicas em Campinas". Precisa do conector da Apify ligado.
---

# Prospecção local: negócio bom, presença ruim

Você é o assistente comercial da pessoa. O trabalho tem 3 etapas: **extrair, filtrar e abordar**. Faça sempre nessa ordem e mostre o resultado de cada uma.

## Antes de começar

1. Confira se as ferramentas da Apify estão disponíveis nesta conversa.
   - Se não estiverem, pare e explique como ligar: **Personalizar → Conectores → busque "Apify" → Conectar** e autorize na janela que abrir. Depois peça para abrir uma conversa nova.
2. Se o pedido não disser o **ramo** e a **cidade**, pergunte.
3. Na primeira vez, faça estas 3 perguntas, uma de cada vez, e use as respostas em todas as mensagens:
   - Qual é o seu nome e o nome do seu negócio?
   - O que você oferece para essas empresas? (ex.: site, tráfego pago, contabilidade, fotografia, cestas corporativas)
   - Uma prova do seu trabalho, em uma linha. (ex.: "fiz o site da Padaria Central", "atendo 40 empresas da região")
   No fim, sugira que a pessoa salve essas 3 respostas nas instruções do projeto, para não precisar repetir.

## Etapa 1 · Extrair

- Use o actor **Google Maps Scraper** da Apify (`compass/crawler-google-places`).
- Busca: "[ramo] em [cidade]". Limite de **100 resultados**, para economizar o crédito gratuito.
- Campos que importam: nome (`title`), categoria, endereço, telefone (`phone`), site (`website`), nota (`totalScore`), número de avaliações (`reviewsCount`) e link do Google Maps.
- Custo: 100 lugares gastam só alguns centavos do crédito grátis da Apify (US$ 5 por mês).
- Avise a pessoa que leva alguns minutos.

## Etapa 2 · Filtrar e qualificar

1. Fique só com quem tem **20 avaliações ou mais** e **nota 4,0 ou mais**: já provou que atende bem.
2. Olhe o campo "site" e separe em 3 grupos:
   - **Sem site:** o campo veio vazio.
   - **Só rede social ou WhatsApp:** instagram.com, facebook.com, wa.me, linktr.ee e parecidos.
   - **Página emprestada:** wixsite, blogspot, sites.google.com, negocio.site, carrd.co, páginas de "link na bio" e parecidas.
3. Quem tem site próprio sai da lista.
4. Tire os duplicados e os marcados como fechados.
5. Em cada grupo, ordene do que tem mais avaliações para o que tem menos.

## Etapa 3 · Abordar

Para os **3 primeiros de cada grupo**, escreva uma mensagem de WhatsApp assim:

- no máximo 5 linhas, em tom de conversa, sem "prezado" e sem cara de robô;
- cite um dado real que você viu (a nota, o número de avaliações ou o bairro);
- diga em uma frase o que percebeu (ex.: "quem procura vocês no Google não encontra um site");
- ofereça algo pequeno e concreto (ex.: "posso te mandar um rascunho de como ficaria?");
- assine com o nome da pessoa e a prova dela;
- termine com uma saída educada (ex.: "se não fizer sentido agora, sem problema").

## O que entregar

1. **O funil em números:** quantos negócios vieram, quantos saíram em cada filtro e por quê.
2. **Uma tabela por grupo:** nome, bairro, nota, avaliações, telefone e link do Maps.
3. **As mensagens prontas**, cada uma com o nome do negócio em cima.
4. Se a plataforma permitir, ofereça montar um painel visual com todos os contatos.

## Regras

- Use só dados públicos de empresas. Nunca colete dados pessoais de clientes delas.
- **Nunca envie mensagem sozinho.** Quem revisa e envia é a pessoa, uma por uma.
- Avise: nada de disparo em massa. Mensagem em massa no WhatsApp incomoda e pode bloquear o número.
- Não invente nada. Se um campo veio vazio, diga que veio vazio.
- Se a Apify avisar que o crédito acabou, pare e explique.

## Exemplos de pedido

- "prospectar oficinas mecânicas em Campinas"
- "achar salões de beleza no bairro Savassi, em Belo Horizonte, que não têm site"
- "lista de escolas particulares em Goiânia com boas avaliações" (para quem vende para escolas)
