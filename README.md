# Enchentes SP

Painel com dados públicos sobre chuva, alertas e alagamentos na cidade de São Paulo (Next.js 16 + TypeScript + Tailwind + Leaflet).

## Páginas
- `/` — alertas INMET/Defesa Civil em texto (com seletor para ver, no lugar deles, as ocorrências registradas no GeoSampa), temperatura atual, chuva nas próximas 2 h, 24 h e 3 dias, situação do CGE e "risco no meu local".
- `/mapa` — alertas, alagamentos do CGE, radar de chuva (RainViewer), áreas de risco hidrológico, manchas de inundação (WMS), ocorrências 2026 (`/mapa?camadas=ocorrencias` abre com essa camada ligada), busca por endereço e geolocalização.
- `/historico` — ocorrências do GeoSampa por subprefeitura e por mês.
- `/metodologia` — como o "Risco no meu local" é classificado, de onde vêm os dados e as limitações (`#limites`). Descreve as regras de `src/lib/risco.ts`: ao mudá-las, atualize a página e `REVISADO_EM`.
- `/noticias` — boletins do CGE (RSS). `/seguranca` — telefones, legendas e dicas.

## Fontes (todas públicas, sem chave)
| Dado | Fonte |
|---|---|
| Clima/previsão | Open-Meteo (CC BY 4.0, uso não comercial) |
| Alertas | INMET `apiprevmet3.inmet.gov.br/avisos/ativos` (filtrado pelo IBGE 3550308) |
| Alagamentos em tempo real | CGE-SP, leitura da página HTML `alagamentos.jsp` (sem API oficial) + geocodificação Nominatim |
| Risco/ocorrências | GeoSampa WFS/WMS |
| Radar | RainViewer |

As rotas `/api/*` fazem proxy, normalização e cache em memória (e servem o último dado bom se a origem falhar). Se a origem fica fora do ar, a falha é lembrada por 30 s (resposta imediata em vez de esperar o timeout) e os avisos do INMET guardados há mais de 3 h deixam de ser exibidos.

`/api/ocorrencias` resume as camadas `risco_ocorrencia_*` do GeoSampa (totais por tipo, últimos 7 e 30 dias e os 10 registros mais recentes) e alimenta o seletor "Ocorrências GeoSampa" da página inicial; reaproveita o mesmo cache de 6 h de `/api/geosampa/<camada>`.

## Executar
```
npm install
npm run dev          # desenvolvimento (service worker só em produção)
npm run build && npm start
npm test             # parsers e utilitários
```
No Windows com política de execução restrita, use `npm.cmd`.

### Instalação no macOS (Apple Silicon ou Intel)

1. Instale o **Node.js 24 LTS**, que inclui o npm, usando o instalador para macOS em [nodejs.org](https://nodejs.org/). Escolha a arquitetura do seu Mac: ARM64 para Apple Silicon ou x64 para Intel. Se já usa um gerenciador de versões do Node.js, selecione a versão 24 nele.
2. Abra o Terminal e confira os pré-requisitos:

   ```bash
   node --version
   npm --version
   git --version
   ```

   O Node.js deve indicar `v24.x.x`. Se o Git não estiver disponível, execute `xcode-select --install`, conclua a instalação das ferramentas de linha de comando da Apple e abra um novo Terminal.

3. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/lsardim1/enchentes-sp.git
   cd enchentes-sp
   npm ci
   ```

4. Inicie a aplicação em desenvolvimento:

   ```bash
   npm run dev
   ```

   Acesse [http://localhost:3000](http://localhost:3000). Para encerrar o servidor, pressione `Control+C` no Terminal. As funcionalidades principais não exigem chaves de API nem arquivo de ambiente; as notificações push são opcionais e precisam da configuração descrita abaixo.

5. Para testar o modo de produção, encerre o servidor de desenvolvimento e execute:

   ```bash
   npm run build
   npm start
   ```

   A aplicação continua disponível em [http://localhost:3000](http://localhost:3000). O service worker só é habilitado nesse modo.

Para validar a instalação:

```bash
npm test
npm run typecheck
npm run lint
```

### GitHub Codespaces

1. `npm ci`
2. `npm run build && npm start` — o service worker (PWA offline) e o push só funcionam em produção.
3. Abra a porta 3000 pela aba **Portas** ou em `https://<nome-do-codespace>-3000.app.github.dev`. A porta é privada por padrão (exige login no GitHub); para abri-la a quem tiver o link: `gh codespace ports visibility 3000:public -c $CODESPACE_NAME`.

`npm run dev` também funciona por essa URL: o `next.config.ts` libera, em `allowedDevOrigins`, o túnel local (`127.0.0.1`) e o host exato do Codespace; sem isso o Next bloqueia o HMR e a página fica em "Carregando…". Se mudar a porta do dev, use `PORT=3001 npm run dev` para o host liberado acompanhar.

O mapa usa os tiles do OpenStreetMap, cuja [política de uso](https://operations.osmfoundation.org/policies/tiles/) exige a URL `https://tile.openstreetmap.org/{z}/{x}/{y}.png` e o cabeçalho `Referer`. O proxy do Codespaces responde com `Referrer-Policy: same-origin`, que suprime o `Referer` e faz o OSM devolver tiles "403 Access blocked"; por isso o `TileLayer` define `referrerPolicy="strict-origin-when-cross-origin"` (o `Referer` leva só a origem do site).

## Push (opcional)
Copie `.env.example` para `.env.local` e gere chaves VAPID (`node -e "console.log(require('web-push').generateVAPIDKeys())"`).
O servidor verifica novos avisos a cada `PUSH_POLL_MINUTES` (ou via `GET /api/push/verificar` com `Authorization: Bearer $CRON_SECRET`).
As inscrições ficam em `.data/push.json` (troque por um banco para multi-instância).

## Limitações
- O parser do CGE depende do HTML da página; há testes com fixture, mas mudanças no site podem exigir ajuste.
- Pontos do CGE sem coordenadas oficiais são geocodificados por rua/bairro (aproximado; pontos da mesma via podem se sobrepor).
- Informativo: não substitui Defesa Civil (199) nem Bombeiros (193).
- O INMET pode ficar fora do ar (ocorreu em 28/11/2026). Quando o INMET, o GeoSampa ou o CGE não respondem, o "Risco no meu local" mostra "não avaliado" (nunca "baixo") e lista as fontes sem resposta.
- As camadas `risco_ocorrencia_*` do GeoSampa trazem ocorrências da Defesa Civil extraídas do SIGRC (Sistema Integrado de Gestão do Relacionamento com o Cidadão), com atualização mensal, segundo o metadado da própria camada. Não são alertas em tempo real: em 28/11/2026, a última ocorrência era de 30/10 e a última carga, de 16/11. Servem de histórico e contexto.
