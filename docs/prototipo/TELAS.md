# TELAS — QueroCasa Redesign (Trilha A — Zero Perda)

**FigCraft Hub:** https://design.apenasgabs.dev/files/51be3b0e-073d-419e-9fc4-72331319573a

---

## Page 1 — `Design System` (3 frames)

| Frame | Dimensões | Descrição |
|-------|-----------|-----------|
| `Color Palette` | `1280×680` | Logo SVG Light/Dark + swatches dos 19 tokens semânticos em Light e Dark com borda visível |
| `Typography Scale & Spacing` | `1280×560` | 5 Text Styles (`24, 20, 16, 14, 12`) + barras visuais de Spacing (`4–32px`) e boxes de Radius (`4–24px`) |
| `Components & Icons` | `1280×620` | Componentes reutilizáveis (`Comp/ButtonPrimary`, `Comp/FilterChip`, `Comp/BadgeNovo`) + matriz de 24 ícones Lucide SVG |

---

## Page 2 — `Antes — Estado Atual` (10 capturas reais via Browserless de `https://querocasa.apenasgabs.dev`)

| Frame | Dimensões | Descrição |
|-------|-----------|-----------|
| `ANTES — Desktop 1440×900 — Compra` | `1440×900` | Produção atual: barra de filtros quebrada em 2 linhas, logo `Quero` sem `Casa`, grid de 4 colunas |
| `ANTES — Desktop Temas Aberto 1440×900` | `1440×900` | Menu real de 32 temas DaisyUI aberto no topo direito |
| `ANTES — Desktop com Mapa 1440×900` | `1440×900` | Split-screen atual com corte horizontal dos cards à esquerda do mapa Leaflet/OSM |
| `ANTES — Tablet 768×1024 — Compra` | `768×1024` | Visão tablet atual com filtros em 3 linhas |
| `ANTES — Mobile 360×680 — Compra` | `360×680` | Sobreposição entre tabs `Comprar/Alugar` e contagem; filtros empilhados empurram cards para fora da dobra |
| `ANTES — Mobile 360×680 — Cards` | `360×680` | Cards reais no mobile (`1/N`, `R$/m²`, `IPTU`, `Ver anúncio`) |
| `ANTES — Mobile Mapa 360×680` | `360×680` | Mapa Leaflet/OSM real posicionado abaixo de toda a lista de 24 cards |
| `ANTES — Loading Mobile 360×680` | `360×680` | Skeleton cards reais durante requisição `/api/listings` |
| `ANTES — Empty Mobile 360×680` | `360×680` | Estado vazio real (`?q=zzzzzzinexistente999`) com CTA `Limpar filtros` |
| `ANTES — Error Mobile 360×680` | `360×680` | Estado de erro real (HTTP 500) com alerta vermelho no topo |

---

## Page 3 — `Depois — QueroCasa Redesign` (20 frames)

| Frame | Dimensões | Tema | Descrição |
|-------|-----------|------|-----------|
| `DEPOIS — Desktop Light 1440×900 — Compra` | `1440×900` | Light | Navbar com logo `QueroCasa`, tabs pill, frescor, filtro em linha única, 8 cards reais (`R$/m²`, `Antes`, `Cond./IPTU`, `Novo`, `Baixou`, `Preço sob consulta`, carrossel `< > + 1/N`) e paginação |
| `DEPOIS — Desktop Dark 1440×900 — Compra` | `1440×900` | Dark | Paridade 100% com Desktop Light incluindo `Portal`, `Ordenar`, `Mais (2)`, `Filtrar`, `Limpar` e `Mapa` |
| `DEPOIS — Desktop com Mapa 1440×900 (Light)` | `1440×900` | Light | Split-screen sem cortes: 2 colunas à esquerda + mapa OSM de Campinas à direita com raio, pinos agrupados, controles `44×44px` e popup `Cambuí (3 imóveis)` |
| `DEPOIS — Desktop com Mapa 1440×900 (Dark)` | `1440×900` | Dark | Split-screen em Dark mode com mapa escuro e popup legível |
| `DEPOIS — Desktop Mais Filtros e Tema 1440×900` | `1440×900` | Light | Popover `Mais filtros` (`Área mínima (m²)` + `Banheiros 1+..4+`) e seletor de tema (`Claro`, `Escuro`, `Sistema`) |
| `DEPOIS — Tablet Light 768×1024 — Compra` | `768×1024` | Light | Layout tablet 2 colunas com filtros em 2 linhas e alvos `≥ 44px` |
| `DEPOIS — Tablet Dark 768×1024 — Compra com Mapa` | `768×1024` | Dark | Split-screen tablet em Dark mode (1 coluna + mapa sticky) |
| `DEPOIS — Mobile Light 360×680 — Compra` | `360×680` | Light | Header limpo sem colisão, busca + `Filtros` (`44×44`) + `Mapa` (`44×44`), chips ativos `44px`, card acima da dobra com carrossel `44×44` e CTA `Ver anúncio` `h=44px` |
| `DEPOIS — Mobile Dark 360×680 — Aluguel` | `360×680` | Dark | Aba `Alugar (1.610)`, `/mês`, toggle `Mapa` presente, tokens escuros |
| `DEPOIS — Mobile Filtros Sheet (Light)` | `360×680` | Light | Bottom sheet completo com todos os filtros (`Tipo`, `Portal`, `Preço mín/máx`, `Quartos`, `Banheiros`, `Garagem`, `Área mínima`, `Distância`, `Ordenar`), fechar `44×44`, rodapé sticky `Limpar` / `Aplicar filtros` (`48px`) |
| `DEPOIS — Mobile Filtros Sheet (Dark)` | `360×680` | Dark | Bottom sheet completo em Dark mode |
| `DEPOIS — Mobile Mapa 360×680 (Light)` | `360×680` | Light | Mapa full-screen mobile com toggle `Lista`, zoom/geolocate `44×44`, raio, pinos e barra peek sem colisão |
| `DEPOIS — Mobile Mapa Popup 360×680 (Light)` | `360×680` | Light | Bottom sheet popup `Cambuí · 3 imóveis` com handle separado acima do título e links `Abrir anúncio` (`h=44px`) |
| `DEPOIS — Mobile Mapa 360×680 (Dark)` | `360×680` | Dark | Mapa mobile com popup em Dark mode |
| `DEPOIS — Loading Mobile 360×680 (Light)` | `360×680` | Light | Skeletons alinhados e status `Buscando imóveis em Campinas` abaixo da busca |
| `DEPOIS — Loading Mobile 360×680 (Dark)` | `360×680` | Dark | Estado loading em Dark mode |
| `DEPOIS — Empty Mobile 360×680 (Light)` | `360×680` | Light | Abas visíveis, ícone vetorial `Search`, CTAs `Limpar filtros` e `Ver todos os imóveis` (`h=44px`) |
| `DEPOIS — Empty Mobile 360×680 (Dark)` | `360×680` | Dark | Estado empty em Dark mode |
| `DEPOIS — Error Mobile 360×680 (Light)` | `360×680` | Light | Alerta de falha de API (`HTTP 500`) com ícone `TriangleAlert` e botão `Tentar novamente` (`h=44px`) |
| `DEPOIS — Error Mobile 360×680 (Dark)` | `360×680` | Dark | Estado error em Dark mode |
