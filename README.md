<div align="center">
  <img width="1500" height="276" alt="DESIGNOSAURUS" src="banner.png" />

  <h3 align="center">A design engine that checks the interface before a beginner sees it</h3>

  <br/>

  <div align="center">
    <a href="#about">About</a> |
    <a href="#quick-start">Quick start</a> |
    <a href="#features">Features</a> |
    <a href="docs/architecture.md">Architecture</a> |
    <a href="docs/roadmap.md">Roadmap</a>
  </div>
</div>

<br/>

<div align="center">

[![GitHub issues](https://img.shields.io/github/issues/achrafS133/DESIGNOSAURUS)](https://github.com/achrafS133/DESIGNOSAURUS/issues)
[![GitHub pull requests](https://img.shields.io/github/issues-pr/achrafS133/DESIGNOSAURUS)](https://github.com/achrafS133/DESIGNOSAURUS/pulls)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

## About

DESIGNOSAURUS is the **Dynamic Design Engine**: an accessibility-oriented design system and validation pipeline for AI-generated interfaces. The long-term goal is to let anyone describe a screen in natural language while a deterministic engine controls its colors, typography, spacing and accessibility.

The current implementation is CLI-first. It resolves industry-specific design tokens, compiles CSS and Tailwind themes, checks contrast, audits and repairs supported TSX classes, and validates static HTML before returning a candidate interface. AI prompt generation and the visual editor are planned next.

| Engine at a glance | Current scope |
| --- | --- |
| Design tokens | 3 tiers: primitive, semantic and adaptive context |
| Theme configurations | 4 industries × 2 modes = 8 themes |
| Contrast checks | 3 declared color pairs per theme; WCAG and APCA |
| Accessibility checks | 16 selected axe-core structural rules |
| Validation pipeline | 5 fail-closed preflight stages |

## Features

- **Design token resolver:** a limited DTCG JSON subset with typed aliases, industry overrides, cycle detection and reference validation.
- **Adaptive themes:** FinTech, HealthTech, DevTools and e-commerce, each with light and dark appearances.
- **Style Dictionary compiler:** generates semantic `--ds-*` CSS variables and Tailwind CSS v4 theme aliases.
- **Contrast engine:** OKLCH-to-sRGB conversion, gamut mapping, WCAG contrast ratios, signed APCA Lc and bounded foreground repair.
- **AST guardrails:** ts-morph checks static TSX classes against approved semantic and structural utilities; supported violations can be repaired and re-audited.
- **Accessibility auditor:** axe-core and jsdom detect structural accessibility issues and produce actionable JSON reports.
- **Unified pipeline:** resolves context, audits code and contrast, renders restricted static JSX and audits the resulting HTML. Failed or incomplete stages block the candidate.

## Quick start

### Requirements

- Node.js 22 or newer
- npm (included with Node.js) or pnpm
- Git

The latest integrated implementation is on the contributor branch:

```sh
git clone --branch feat/validation-pipeline https://github.com/adamfutur/DESIGNOSAURUS.git
cd DESIGNOSAURUS
npm install --include=dev
npm test
npm run typecheck
npm run build:tokens
```

If you already cloned this fork, fetch and switch to `feat/validation-pipeline` instead. Use `pnpm install` and the equivalent pnpm scripts if pnpm is your chosen package manager. Avoid mixing lockfiles.

### Run the full validation pipeline

```sh
npm run validate -- examples/pipeline-page.tsx fintech light "Account settings" --repair
```

The example contains intentionally invalid design classes. The repair option proposes supported semantic replacements, rechecks the source and color tokens, and audits the HTML derived from the repaired source.

A successful report has `pass: true`, `status: "static-preflight-passed"` and `browserVerified: false`. It includes the candidate TSX, static HTML, resolved tokens and stage reports. A failed stage prevents candidate output. Source files are never overwritten by these repair commands.

### CLI reference

| Command | Purpose |
| --- | --- |
| `npm test` | Run all seven test files |
| `npm run typecheck` | Type-check the TypeScript compiler |
| `npm run theme -- fintech dark` | Print resolved semantic tokens |
| `npm run build:tokens` | Compile all eight themes |
| `npm run build:tokens -- healthtech dark` | Compile one theme |
| `npm run contrast` | Audit all theme contrast pairs |
| `npm run contrast -- all all --repair` | Return repaired token candidates |
| `npm run guard -- examples/guardrail-button.tsx --repair` | Audit and repair supported TSX violations |
| `npm run a11y -- examples/accessibility-valid.html` | Audit static HTML |
| `npm run validate -- examples/pipeline-page.tsx fintech light "Account settings" --repair` | Run the unified preflight |

The intentionally invalid HTML and TSX examples are useful for testing failure paths. Audit commands return a nonzero exit code when checks fail or remain unresolved.

## Architecture

```mermaid
flowchart TD
    A["TSX + industry + mode"] --> B["Resolve semantic tokens"]
    B --> C["AST audit / optional repair"]
    C --> D["WCAG + APCA / optional repair"]
    D --> E["Restricted static JSX renderer"]
    E --> F["axe-core structural audit"]
    F --> G["Static candidate + reports"]
    C -. failure .-> H["Block candidate"]
    D -. failure .-> H
    E -. failure .-> H
    F -. failure or incomplete .-> H
```

The compiler is a separate path that exports resolved token themes as CSS and Tailwind definitions. Applying repaired pipeline tokens to compiled CSS and integrating a real browser preview are future work.

### Industry packs

| Industry | Default mode | WCAG ratio target | APCA absolute Lc target |
| --- | --- | ---: | ---: |
| FinTech | Light | 7:1 | 75 |
| HealthTech | Light | 7:1 | 75 |
| DevTools | Dark | 5.5:1 | 60 |
| E-commerce | Light | 4.5:1 | 60 |

Both light and dark modes are available for every industry. The DevTools ratio and APCA thresholds are project policies, not official WCAG conformance levels. APCA targets are provisional and not yet font-size/weight-aware.

### Use the compiled themes

After running the token build, each theme is written to:

```text
dist/<industry>/<mode>/
├── theme.css
└── tailwind.css
```

In a Tailwind v4 application, import one selected theme (adjust the relative path for your app):

```css
@import "tailwindcss";
@import "./dist/fintech/light/tailwind.css";
```

Then use semantic utilities rather than hardcoded visual values:

```tsx
export const Action = () => (
  <button
    type="button"
    className="bg-action-primary text-text-on-accent rounded-card p-content font-body"
  >
    Continue
  </button>
);
```

## Project structure

```text
DESIGNOSAURUS/
├── tokens/
│   ├── primitive.json
│   ├── semantic.json
│   ├── contexts/        # Industry overrides
│   └── modes/           # Alternate appearance overrides
├── src/
│   ├── tokens/          # Resolver, theme loader and CLI
│   ├── compiler/        # Style Dictionary CSS / Tailwind compiler
│   ├── contrast/        # WCAG, APCA and foreground repair
│   ├── guardrails/      # TSX AST checks and repair
│   ├── accessibility/  # axe-core DOM audit and reporting
│   └── pipeline/       # Static renderer and validation orchestration
├── scripts/             # Token build entry point
├── examples/            # Valid and invalid fixtures
├── test/                # Unit and integration tests
├── docs/                # Design specification and development guide
└── package.json
```

## Tech stack

| Layer | Technology |
| --- | --- |
| Runtime and tooling | Node.js, TypeScript, tsx |
| Token compilation | DTCG-style JSON, Style Dictionary, Tailwind CSS v4 output |
| Contrast | OKLCH, WCAG 2.2 relative luminance, apca-w3 |
| Static analysis | ts-morph, TypeScript AST |
| Accessibility | axe-core, jsdom |
| Tests | Node.js test runner |

## Status and roadmap

This is an early development implementation, not a production release.

| Phase | Status |
| --- | --- |
| 1. Token core | Implemented; full build verification required |
| 2. Guardrail engine | Static pipeline implemented; integration verification ongoing |
| 3. AI classifier and generation | Next: prompt classification, JSON Schema and Vercel AI SDK |
| 4. Editor and sandbox | Planned: Next.js, live preview and export |
| 5. Accounts and subscriptions | Planned: Supabase and Stripe |
| 6. Beta | Planned: user testing and paid launch |

See the [roadmap](docs/roadmap.md) for original milestones. The under-four-second generation target has not been benchmarked. The `generate` CLI is not implemented yet.

### Current limitations

- Static preflight supports a single parameterless arrow component with literal native JSX, not arbitrary React applications.
- The AST guardrail is a restrictive starter policy, not a general Tailwind linter or a security sandbox.
- Contrast auditing checks declared opaque token pairs, not every rendered text/background combination.
- jsdom does not provide real browser layout. Keyboard interaction, focus, rendered contrast and screen reader behavior need additional verification.
- Passing the selected checks does not establish WCAG compliance or publication readiness.
- All tests, type checking and theme builds must pass before merging or releasing.

## Documentation

| Document | Description |
| --- | --- |
| [Development guide](docs/development.md) | CLI commands and implementation details |
| [Overview](docs/overview.md) | Product goals and rationale |
| [Architecture](docs/architecture.md) | Four-gate product architecture |
| [Design tokens](docs/design-tokens.md) | Token hierarchy and industry packs |
| [Guardrails](docs/guardrails.md) | Contrast, AST and accessibility strategy |
| [Tech stack](docs/tech-stack.md) | Technology choices and performance goals |
| [Roadmap](docs/roadmap.md) | Planned development phases |
| [References](docs/references.md) | Specifications and libraries |

## Contributing

Contributions from designers, developers and beginners are welcome. Start by reading the [development guide](docs/development.md).

Fork the upstream repository, create a feature branch from the appropriate development base, install dependencies, and run the tests, type checker and token build. Include regression tests for new guardrail cases and explain any remaining limitations in your pull request.

Open issues and pull requests in the [upstream project](https://github.com/achrafS133/DESIGNOSAURUS).

## License

Licensed under the [MIT License](LICENSE).

## Brand

The project mark is a stegosaurus. The plates on its back carry design and code icons: interface, brush, components, color, layout grids, and source code. Use [`logo_project.png`](logo_project.png) when you need the logo.

<p align="center">
  <img alt="DESIGNOSAURUS terminal card: the stegosaurus drawn in characters, with the product readout beside it" src="designosaurus-terminal.svg" />
</p>
