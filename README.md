# SANTIAGO SECURITY LAB

> Personal cybersecurity portfolio, security research, technical projects and CVE intelligence platform.

This repository contains Santiago Taborda Valencia's professional cybersecurity portfolio foundation, technical publication framework, and public vulnerability intelligence dashboard.

## Technology

- Astro for static site generation
- TypeScript for application and build-time scripts
- Markdown for blog and project content
- GitHub Actions for validation and deployment
- GitHub Pages for static hosting

## Development status

**Phase 5 complete; Phase 6 security review complete; Phase 7 deployed.** Astro provides static routes for the portfolio, technical blog, and CVE Intelligence. The vulnerability dataset is generated from NVD API 2.0, CISA KEV, and FIRST EPSS, schema-validated before it replaces the last valid file, and rendered statically. It selects up to 500 newest NVD publications from a 30-day window plus KEV entries newly added in that window. The dashboard supports local filters and CVE detail pages. Blog content remains editorial and only `published` entries appear. Professional data, blog entries, research notes, and projects remain empty. GitHub Pages serves the site from `develop`: <https://ravenstorm23.github.io/santiago-security-lab/>.

## Current capabilities

- Professional portfolio routes and approved contact links
- Markdown-based technical blog
- Structured project and credential sections awaiting owner-approved records
- Build-time CVE data collection from public sources

## Architecture

- [Professional content architecture](docs/architecture/architecture.md)
- [Content model and editorial validation](docs/architecture/content-model.md)

## Local development

The project runtime is Node.js `24.20.0`, declared in `.nvmrc`. That release bundles npm `11.19.0`; use a version manager or the matching Node.js distribution to select it before running project commands. Astro's package metadata declares a broader compatibility floor of Node.js `22.23.4` and npm `9.6.5`; the project standardizes development and CI on the tested `24.20.0` runtime.

```sh
node --version
npm --version
npm ci
npm run dev
```

## Validation and build

```sh
npm run check
npm test
npm run build
npm run verify:static
npm run preview
```

The static output targets `https://ravenstorm23.github.io/santiago-security-lab/` using the `/santiago-security-lab` base path. GitHub Actions validates changes on `main` and `develop`; the Pages workflow builds and deploys `develop`. The CVE refresh workflow is present on `develop`; its schedule and manual trigger become available after that workflow is present on the default branch.

Project, article, research, and professional data collections are empty at this stage. The public routes are present, but do not imply that any candidate data has been approved. Blog search and category filters run locally in the browser and use only published articles generated into the static page. CVE intelligence is separate from editorial content; automated source updates never create blog articles. CVSS, CISA KEV and EPSS remain distinct fields with source dates. Public queries return only schema-validated records at `published`; certifications, courses, and badges remain separate data entities. Editorial history and build checks validate the required review sequence. This records workflow integrity in Git and at build time; it does not authenticate contributors with source access.

## License

No license has been selected yet.
