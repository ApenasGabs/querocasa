# COBERTURA — QueroCasa Redesign (Trilha A — Zero Perda)

**FigCraft Hub:** https://design.apenasgabs.dev/files/51be3b0e-073d-419e-9fc4-72331319573a  
**Auditoria FigCraft (`design.audit`):** `100.0 / 100` — **`0` high, `0` medium, `0` low** (`3.206` nós, `12` styles, `19` variables, `20` imagens reais)  
**Cobertura total:** **100%** dos itens `F01`–`F06` + `F07` (contrato de API preservado)

---

## F01 — Cabeçalho Global, Nova Marca & Tema

| Item | Status | Evidência no Protótipo |
|------|--------|------------------------|
| Logo/wordmark `QueroCasa` vetorial SVG em linha única (sem emoji, sem quebra) | ✅ | `Color Palette`, todas as telas `DEPOIS` Desktop/Tablet/Mobile |
| Alternador `Comprar (N)` \| `Alugar (N)` com contadores reais | ✅ | `DEPOIS Desktop Light/Dark`, `Tablet`, `Mobile Compra/Aluguel/Empty/Error` |
| Contagem dinâmica com singular/plural (`1 imóvel` / `N imóveis`) | ✅ | `DEPOIS Desktop Light/Dark` (`1.098 imóveis`), `Mobile Compra/Aluguel` |
| Badge de frescor dos dados (`Coleta há 4h` / `Há 4h`) | ✅ | `DEPOIS Desktop`, `Mobile Light/Dark/Empty/Error` |
| Seletor de tema Light / Dark (`44×44px` mobile, `108×44px` desktop + popover) | ✅ | `DEPOIS Desktop Mais Filtros e Tema`, toggle em todas as telas |
| Zero overflow horizontal e zero colisão no `360×680` | ✅ | Todas as 13 telas `DEPOIS Mobile 360×680` |

## F02 — Busca, Filtros & Sincronização com URL

| Item | Status | Evidência no Protótipo |
|------|--------|------------------------|
| Busca por bairro/endereço (`?q=`) com ícone vetorial `Search` | ✅ | `DEPOIS Desktop`, `Tablet`, `Mobile` (`h=44px`) |
| Autocomplete com 394 bairros & normalização sem acentos (NFD) | ✅ doc | Mantido via `GET /api/geolocations` e `PropertyNavbarFilters.tsx` |
| Faixa de preço (`?min=` / `?max=`) sem teto oculto no reset | ✅ | `DEPOIS Desktop`, `Tablet`, `Mobile Filtros Sheet (Light & Dark)` |
| Tipo de imóvel (`?imovel=`) | ✅ | `DEPOIS Desktop`, `Tablet`, `Mobile Filtros Sheet (Light & Dark)` |
| Quartos (`?quartos=`) | ✅ | `DEPOIS Desktop`, `Tablet`, `Mobile Filtros Sheet (Light & Dark)` |
| Garagem / Vagas (`?vagas=`) | ✅ | `DEPOIS Desktop`, `Tablet`, `Mobile Filtros Sheet (Light & Dark)` |
| Distância máxima do centro (`?dist=`) | ✅ | `DEPOIS Desktop`, `Mobile Filtros Sheet (Light & Dark)` |
| Portal / Fonte (`?portal=`) | ✅ | `DEPOIS Desktop Light/Dark/Mapa`, `Tablet`, `Mobile Filtros Sheet` |
| Ordenação (`?ordenar=`) | ✅ | `DEPOIS Desktop Light/Dark/Mapa`, `Tablet`, `Mobile Filtros Sheet` |
| Ações `Filtrar`, `Limpar` e toggle `Mapa` / `Ocultar mapa` | ✅ | `DEPOIS Desktop Light/Dark/Mapa`, `Tablet`, `Mobile` |
| Drawer/Popover `Mais filtros`: `Área mínima (m²)` (`?area=`) e `Banheiros` (`?banheiros=`) | ✅ | `DEPOIS Desktop Mais Filtros e Tema`, `Mobile Filtros Sheet (Light & Dark)` |
| Rodapé sticky do sheet sempre visível (`Limpar` + `Aplicar filtros`, `h=48px`) | ✅ | `DEPOIS Mobile Filtros Sheet (Light & Dark)` |
| Chips de filtros ativos removíveis (`h=44px`) | ✅ | `DEPOIS Mobile Light 360×680 — Compra` (`Casa ×`, `3+ qtos ×`) |
| Sincronização de query params na URL (`?tipo=`, `?q=`, `?min=`, etc.) | ✅ doc | Contrato `Home.tsx` preservado integralmente |

## F03 — Grid & Card de Imóvel

| Item | Status | Evidência no Protótipo |
|------|--------|------------------------|
| Grid responsivo (4-col desktop, 2-col desktop mapa/tablet, 1-col mobile) | ✅ | `DEPOIS Desktop`, `Desktop com Mapa`, `Tablet`, `Mobile` |
| Fotos reais do imóvel (sem `[Foto]`, `referrerPolicy="no-referrer"`) | ✅ | Todos os cards `DEPOIS` usam fotos reais da API QueroCasa |
| Carrossel `<` / `>` (`44×44px` no mobile/tablet) + contador `1/N` | ✅ | Todos os cards `DEPOIS` |
| Badges: Portal, Tipo (`Casa`/`Apto`/`Kitnet`), `Novo` (≤48h), `Baixou` | ✅ | `DEPOIS Desktop`, `Tablet`, `Mobile` |
| Preço BRL + `/mês` no Aluguel | ✅ | `DEPOIS Mobile Dark — Aluguel` (`R$ 2.850/mês`) |
| `R$/m²` na Compra | ✅ | Cards de compra (`R$ 4.850/m²`, `R$ 6.750/m²`, etc.) |
| `"Preço sob consulta"` quando ausente | ✅ | Card 4 (`Centro, Campinas`) em `DEPOIS Desktop Light/Dark/Mapa` |
| Preço anterior riscado (`Antes: R$ ...`) | ✅ | Cards `Vila Iza`, `Chapadão`, `Nova Europa`, `Cambuí Aluguel` |
| Linha secundária `Cond. • IPTU` | ✅ | Todos os cards `DEPOIS` |
| Distância do centro com ícone SVG `MapPin` (`X.X km do centro`) | ✅ | Todos os cards `DEPOIS` |
| Specs (`m² • quartos • banheiros • vagas`), bairro/cidade, `Atualizado há X` | ✅ | Todos os cards `DEPOIS` |
| CTA `Ver anúncio` com alvo de toque `≥ 44×44px` | ✅ | `142×44px` no mobile/tablet, `132×44px` no desktop |

## F04 — Mapa Interativo

| Item | Status | Evidência no Protótipo |
|------|--------|------------------------|
| Desktop split-screen (lista à esquerda sem cortes + mapa OSM sticky à direita) | ✅ | `DEPOIS Desktop com Mapa 1440×900 (Light & Dark)` |
| Mobile alternância Lista ↔ Mapa (`Lista` / `Mapa`, `h=44px`) | ✅ | `DEPOIS Mobile Light/Dark`, `Mobile Mapa Light/Dark` |
| Controles de zoom `+`/`-` (`44×44px`) e geolocalização `LocateFixed` (`44×44px`, sem tofu) | ✅ | `DEPOIS Desktop/Tablet/Mobile Mapa` |
| Círculo de raio para `maxDistanceKm` ativo | ✅ | `DEPOIS Desktop/Tablet/Mobile Mapa` |
| Marcadores agrupados por coordenada (`12`, `8`, `5`) | ✅ | `DEPOIS Desktop/Tablet/Mobile Mapa` |
| Popup com bairro, quantidade, imóveis, specs e `Abrir anúncio` (`h=44px`) em Light & Dark | ✅ | `DEPOIS Desktop com Mapa (Light & Dark)`, `Mobile Mapa Popup (Light)`, `Mobile Mapa (Dark)` |

## F05 — Paginação

| Item | Status | Evidência no Protótipo |
|------|--------|------------------------|
| `24` imóveis por página (`?pagina=`) | ✅ doc | `defaultFilters.limit = 24` preservado |
| Controles `Anterior`, `Página 1 de 46`, `Próxima` (`h=44px`, disabled visível) | ✅ | `DEPOIS Desktop Light/Dark/Mapa`, `Tablet` |

## F06 — Matriz de Estados, Temas & Viewports

| Item | Status | Evidência no Protótipo |
|------|--------|------------------------|
| Estado `default` Compra & Aluguel | ✅ | Desktop, Tablet e Mobile |
| Estado `loading` (skeletons sem sobreposição) | ✅ | `DEPOIS Loading Mobile 360×680 (Light & Dark)` |
| Estado `empty` (ambas as abas visíveis + `Limpar filtros`) | ✅ | `DEPOIS Empty Mobile 360×680 (Light & Dark)` |
| Estado `error` (alerta HTTP 500 + `Tentar novamente`) | ✅ | `DEPOIS Error Mobile 360×680 (Light & Dark)` |
| Overlays: Seletor de tema, `Mais filtros` popover, Sheet filtros mobile, Popup mapa | ✅ | 5 frames dedicados de overlay |
| Temas Light & Dark via Variables + WCAG AA `≥ 4.5:1` + 0 emojis (`icon.emoji = 0`) | ✅ | `design.audit` = `100.0 / 100` (`0` findings) |
| Viewports `360×680`, `768×1024`, `1440×900` (e `ANTES` reais em `docs/prototipo/antes/`) | ✅ | 10 capturas reais `ANTES` + 20 telas `DEPOIS` |

## F07 — Contrato de API Preservado

| Rota | Status |
|------|--------|
| `GET /api/listings` + todos os query params | ✅ preservado (zero alteração de código de produção) |
| `GET /api/geolocations` | ✅ preservado |
| `GET /api/healthz` | ✅ preservado |
| `GET /api/runs` | ✅ preservado |

---

## Resumo Quantitativo

| Métrica | Valor |
|---------|-------|
| Itens funcionais cobertos (`F01`–`F07`) | **100%** |
| Frames `Design System` | **3** |
| Capturas reais `ANTES` (Browserless) | **10** |
| Frames `DEPOIS` (`1440×900`, `768×1024`, `360×680`, Light/Dark) | **20** |
| Score `design.audit` (`querocasa-redesign.figcraft`) | **100.0 / 100** (`0` high, `0` medium, `0` low) |
| **FigCraft Hub** | https://design.apenasgabs.dev/files/51be3b0e-073d-419e-9fc4-72331319573a |
