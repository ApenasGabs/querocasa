# QueroCasa — Rebranding & Redesign de UI

**FigCraft Hub:** https://design.apenasgabs.dev/files/51be3b0e-073d-419e-9fc4-72331319573a  
**Projeto:** Kraken Studio / querocasa  
**Trilha:** A — Redesign de App Existente (Zero Perda)  
**Auditoria FigCraft (`design.audit`):** `100.0 / 100` (`0` high, `0` medium, `0` low · `3.206` nós · `12` styles · `19` variables)  

---

## Identidade de Marca

### Logo / Wordmark
- **Nome:** `QueroCasa` (exibido em linha única com `textAutoResize: widthAndHeight`, sem quebras)
- **Marca Vetorial:** Monograma arquitetônico SVG customizado (`28×28px`, telhado em `color/brand/primary` + portal em `color/brand/accent` dentro de contêiner suavizado)
- **Tipografia da marca:** Inter SemiBold `20px`
- **Zero emojis:** Todos os ícones da interface utilizam exclusivamente vetores SVG da biblioteca **Lucide**

---

## Tokens de Cor Semânticos (Variables Light / Dark — WCAG AA ≥ 4.5:1)

| Token | Light | Dark | Uso |
|-------|-------|------|-----|
| `color/brand/primary` | `#0F766E` | `#2DD4BF` | Ações principais, abas ativas, links, pinos |
| `color/brand/on-primary` | `#FFFFFF` | `#042F2E` | Texto e ícones sobre `brand/primary` |
| `color/brand/primary-soft` | `#CCFBF1` | `#134E4A` | Chips ativos, popovers selecionados, círculo do mapa |
| `color/brand/accent` | `#B45309` | `#FBBF24` | Destaque de queda de preço (`Baixou`), pino selecionado |
| `color/brand/accent-soft` | `#FEF3C7` | `#451A03` | Fundo de badge `Baixou` |
| `color/bg/page` | `#F8FAFC` | `#0B1120` | Fundo global das páginas |
| `color/bg/surface` | `#FFFFFF` | `#111827` | Cards, navbar, bottom sheets, popovers |
| `color/bg/subtle` | `#F1F5F9` | `#1E293B` | Inputs secundários, segmented tabs, skeletons |
| `color/text/primary` | `#0F172A` | `#F8FAFC` | Títulos, preços, specs principais |
| `color/text/secondary` | `#475569` | `#94A3B8` | Subtítulos, placeholders, metadados |
| `color/border/default` | `#0F172A18` | `#F8FAFC19` | Hairlines de cards, inputs e swatches |
| `color/border/subtle` | `#0F172A10` | `#F8FAFC14` | Divisores internos e bordas suaves |
| `color/status/success` | `#065F46` | `#6EE7B7` | Badge `Novo`, indicador de frescor da coleta |
| `color/status/success-soft` | `#D1FAE5` | `#064E3B` | Fundo de `Novo` e frescor |
| `color/status/error` | `#B91C1C` | `#FCA5A5` | Estado de erro de API e botão `Tentar novamente` |
| `color/status/error-soft` | `#FEE2E2` | `#450A0A` | Card de erro |
| `color/overlay/scrim` | `#0F172A80` | `#020617B3` | Scrim de bottom sheet |
| `color/overlay/badge-dark` | `#0F172AE6` | `#020617E6` | Badges de portal, setas e contador `1/N` sobre fotos |
| `color/overlay/on-badge-dark` | `#FFFFFF` | `#F8FAFC` | Texto/ícones sobre `badge-dark` |

---

## Tipografia (5 Níveis — Todos ≥ 12px)

| Estilo | Tamanho | Peso | Uso |
|--------|---------|------|-----|
| `Heading/24` | `24px` | `600` | Cabeçalhos de seção do Design System |
| `Title/20` | `20px` | `600` | Wordmark `QueroCasa`, preço do imóvel, títulos de sheet/empty/error |
| `Body/16` | `16px` | `500` | CTAs principais (`Aplicar filtros`, `Limpar filtros`, `Tentar novamente`) |
| `Caption/14` | `14px` | `400/500` | Abas `Comprar`/`Alugar`, inputs, filtros, specs, bairro/cidade, `Ver anúncio` |
| `Label/12` | `12px` | `500/600` | Badges (`Portal`, `Tipo`, `Novo`, `Baixou`), `R$/m²`, `Antes: R$ ...`, `Cond. • IPTU`, `1/N` |

Família: **Inter** (system-ui fallback). Nenhuma fonte menor que `12px`.

---

## Espaçamento (4px Grid) & Border Radius

| Token | Valor | Uso |
|-------|-------|-----|
| `space/1` | `4px` | Gap mínimo interno |
| `space/2` | `8px` | Gap entre badges e controles |
| `space/3` | `12px` | Padding de botões e inputs |
| `space/4` | `16px` | Padding padrão de cards e margens mobile |
| `space/6` | `24px` | Padding desktop e espaçamento de seções |
| `space/8` | `32px` | Margens do Design System |
| `radius/xs` | `4px` | Handle de sheet e barras |
| `radius/sm` | `8px` | Inputs, selects, badges, botões compactos |
| `radius/md` | `12px` | Cards, segmented tabs, popovers, botões principais |
| `radius/lg` | `16px` | Bottom sheets, painéis de mapa, cards de estado |
| `radius/xl` | `24px` | Pílulas de filtro ativo e pinos circulares |

---

## Ergonomia & Alvos de Toque (`360×680` e `768×1024`)

- **Navbar mobile:** logo `QueroCasa` + freshness + botão tema (`44×44px`) na linha 1; abas `Comprar (N)` | `Alugar (N)` (`h=44px`) na linha 2 (sem sobreposição).
- **Busca mobile:** input `Bairro ou endereço` (`h=44px`) + botão `Filtros avançados` (`44×44px`) + botão `Mapa` (`44×44px`).
- **Chips ativos:** pílulas removíveis com `h=44px`.
- **Card de imóvel:** setas de carrossel `<` / `>` (`44×44px` no mobile/tablet), contador `1/N`, e CTA `Ver anúncio` (`h=44px`).
- **Bottom Sheet de Filtros:** cobre 100% dos filtros `F02` (incluindo `Área mínima (m²)` e `Banheiros`), botão fechar `44×44px`, campos `h=44px` e rodapé sticky com `Limpar` e `Aplicar filtros` (`h=48px`).
- **Mapa & Popup:** controles de zoom `+`/`-` (`44×44px`), geolocalização `LocateFixed` (`44×44px`), handle do popup separado em faixa própria acima do cabeçalho e links `Abrir anúncio` (`h=44px`).

---

## Referências Visuais Aplicadas

- **Dribbble** (`https://dribbble.com`): layouts split-view mapa + lista em Light e Dark mode, superfícies em slate escuro com bordas hairline e destaque em teal/âmbar para pinos e ofertas.
- **Mobbin** (`https://mobbin.com`): padrões mobile-first de busca imobiliária (Airbnb, Zillow, Redfin) com barra de busca compacta + trigger de bottom sheet, filtros avançados com rodapé sticky e sheet de detalhes sobre o mapa.
- **Awwwards** (`https://www.awwwards.com`): hierarquia tipográfica limpa, espaçamento generoso entre fotografia e dados financeiros, e contraste editorial elevado entre preço, variação (`Antes: R$ ...`) e especificações.
- **Benchmark nacional (QuintoAndar):** clareza imediata na alternância `Comprar` / `Alugar`, leitura direta de `Cond. • IPTU` e tags de redução de preço.
