# QueroCasa

Agregador de imóveis em **Campinas/SP** (**Compra** e **Aluguel**), priorizando anúncios **mais recentes** dentro da faixa de preço configurada.

## Arquitetura

- **Frontend:** React + Vite + TypeScript + Tailwind CSS + DaisyUI + Leaflet
- **Backend:** Hono + Node 22 + `node:sqlite` (WAL mode)
- **Coleta:** Worker separado [`ApenasGabs/queroDados`](https://github.com/ApenasGabs/queroDados) rodando no Homelab Dell (Browserless CDP) e enviando lotes para `/api/ingest/*` via Bearer token (`INGEST_API_KEY`).

## Banco de dados (`SQLite`)

Criado automaticamente em `${DATA_DIR}/querocasa.db`:
- `listings`: anúncios canônicos deduplicados por `(source, transaction_type, canonical_url)`.
- `price_history`: histórico de variações de preço (habilita badge **Baixou**).
- `geocode_cache`: cache de coordenadas de bairros de Campinas (semeado automaticamente com `server/seed/campinas-neighborhoods.json`).
- `scrape_runs`: histórico de execuções por portal/modo (só contabiliza ausências em runs `success` completos).

## Rotas da API

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/healthz` | Pública | Status, contagens ativas/removidas e cache geo |
| `GET` | `/api/ping` | Pública | Ping simples |
| `GET` | `/api/listings` | Pública | Busca filtrada, paginada e ordenada (`transactionType`, `q`, `minPrice`, `maxPrice`, `rooms`, `maxDistanceKm`, `source`, `sort`, `page`, `limit`) |
| `GET` | `/api/geolocations` | Pública | Bairros de Campinas cacheados com coordenadas |
| `GET` | `/api/runs` | Pública | Últimas execuções de coleta |
| `POST` | `/api/ingest/runs` | Bearer | Inicia um run de coleta |
| `POST` | `/api/ingest/listings` | Bearer | Upsert em lote de anúncios normalizados |
| `POST` | `/api/ingest/runs/:runId/finish` | Bearer | Finaliza run e aplica política segura de remoção |

## Execução local

```bash
npm install
npm run build
INGEST_API_KEY=dev-secret npm start
```

Desenvolvimento (API + Vite em paralelo):

```bash
INGEST_API_KEY=dev-secret npm run dev:api
npm run dev
```

## Validação

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Deploy no Homelab Dell (Docker / ZimaOS)

```bash
mkdir -p /DATA/AppData/querocasa
# Configure INGEST_API_KEY em /DATA/AppData/querocasa/.env (chmod 600)
docker compose up -d --build
```
