# QueroCasa — Rebranding & Redesign de UI

**FigCraft Hub:** https://design.apenasgabs.dev/files/f2cfcb9b-dfb0-4b13-bc12-548bfdac2c42  
**Projeto:** Kraken Studio / querocasa  
**Trilha:** A — Redesign de App Existente (Zero Perda)  
**Data:** 2026-12-29  

---

## Identidade de Marca

### Logo / Wordmark
- Nome: **QueroCasa**
- Estilo: Wordmark tipográfico + triângulo (▲) como ícone de "casa" em âmbar
- Fonte: Inter Bold 22px
- Cor principal Light: `#0D7C66` (Deep Teal)
- Cor principal Dark: `#34D399` (Emerald)
- Sem emoji — ícone vetorial implícito (▲ = telhado)

---

## Tokens de Cor (Variables Light/Dark)

| Token | Light | Dark |
|-------|-------|------|
| `color/brand/primary` | `#0D7C66` | `#34D399` |
| `color/brand/accent` | `#F59E0B` | `#F59E0B` |
| `color/bg/page` | `#F8FAFC` | `#0F172A` |
| `color/bg/surface` | `#FFFFFF` | `#1E293B` |
| `color/text/primary` | `#0F172A` | `#F1F5F9` |
| `color/text/secondary` | `#64748B` | `#94A3B8` |
| `color/border` | `#E2E8F0` | `#334155` |
| `color/status/success` | `#10B981` | `#10B981` |
| `color/status/error` | `#EF4444` | `#EF4444` |

**Contraste (WCAG AA ≥ 4.5:1):** auto-corrigido via `design.fix` — 0 findings de alta severidade.

---

## Tipografia

| Escala | Tamanho | Peso | Uso |
|--------|---------|------|-----|
| Display | 32px | 700 | Hero headings |
| Heading | 24px | 600 | Títulos de seção |
| Title | 20px | 500 | Card title, modal title |
| Body | 16px | 400 | Texto principal |
| Caption | 13px | 400 | Metadados, datas |
| Label | 11px | 500 | Badges, tabs, chips |

Família: **Inter** (system-ui fallback)

---

## Tokens de Espaçamento & Radius

| Token | Valor | Uso |
|-------|-------|-----|
| `radius/xs` | 4px | Separadores, chips pequenos |
| `radius/sm` | 8px | Botões, inputs |
| `radius/md` | 12px | Cards |
| `radius/lg` | 16px | Sheets, modais |
| `radius/xl` | 24px | Badges, pills |
| `space/2` | 8px | gap mínimo |
| `space/3` | 12px | padding small |
| `space/4` | 16px | padding médio |
| `space/6` | 24px | padding grande |

---

## Componentes Principais

### Navbar Principal (F01)
- Logo QueroCasa com ícone ▲ âmbar
- Tabs pill `Comprar (N) | Alugar (N)` — estado ativo em primary, inativo em surface
- Badge de frescor: `● Coleta há X min` em verde sobre fundo `#ECFDF5`
- Contador `N imóveis` em text/secondary
- Toggle Light/Dark no lado direito

### Barra de Filtros (F02)
- Input de busca com ícone 🔍 (w=268px desktop, full-width mobile)
- Price range: dois inputs numéricos lado a lado com `—` entre eles
- Selects pills para: Tipo, Quartos, Garagem, Distância, Portal, Ordenar
- Botões CTA: `Filtrar` (primary filled) + `Limpar` (ghost) + `🗺 Mapa` (ghost)
- Mobile: busca + botão ⚙ (filtros drawer) + botão 🗺 (mapa toggle)
- Active filter chips: pills `#ECFDF5` com `✕` para remover filtros individuais

### Card de Imóvel (F03)
- Imagem 175px de altura com corner radius só no topo
- Badges sobrepostos: Portal (dark filled), Tipo (surface border), `Novo` (green), `Baixou` (amber)
- Preço em 19px Bold + `/mês` para aluguel
- `R$/m²` alinhado à direita (Compra)
- `📍 X.X km do centro` em primary color
- Specs: `m² • quartos • banheiros • vagas`
- Footer com `Atualizado há X` + botão `Ver anúncio →` (primary filled, h=32)
- Border radius: 14px

### Mapa Interativo (F04)
- Fundo OSM azul claro `#BAE6FD`
- Controles de zoom no canto superior direito (surface card)
- Marcadores agrupados: círculos teal com contagem branca
- Círculo de raio translúcido (`#ECFDF5` sobre o mapa)
- Popup com lista de imóveis: Bairro (N), separadores, preço/specs e link `→`
- Botão de geolocalização `📍` no canto inferior direito

### Paginação (F05)
- `← Anterior` (ghost) | `Página X de Y` (medium) | `Próxima →` (primary filled)
- Altura 32px, border radius 8px

### Estados (F06)
- **Loading:** skeleton cards com shimmer visual hint, texto "Carregando imóveis..."
- **Empty:** ilustração circular, título Bold, subtexto, 2 CTAs (`Limpar filtros` + `Ver todos`)
- **Error:** card com borda `#FCA5A5`, ícone ⚠, texto em vermelho, botão `Tentar novamente`

---

## Viewports Cobertos

| Viewport | Descrição |
|----------|-----------|
| 360×680 | Mobile Chrome/Android — altura útil real |
| 1440×900 | Desktop padrão |

---

## Referências Visuais Aplicadas

Benchmarks consultados no domínio imobiliário:
- **QuintoAndar:** paleta teal/verde como cor de confiança, tabs Comprar/Alugar em pill
- **Airbnb:** layout de cards com badge de tipo e foto prominente
- **Zillow:** split-screen com mapa sticky + lista scrollável
