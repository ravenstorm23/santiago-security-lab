# SANTIAGO TABORDA VALENCIA

> Professional cybersecurity portfolio, technical projects and vulnerability intelligence.

This repository contains Santiago Taborda Valencia's public professional portfolio, project records, technical publication framework, and vulnerability intelligence dashboard.

## Technology

- Astro for static site generation
- TypeScript for application and build-time scripts
- Markdown for blog and project content
- GitHub Actions for validation and deployment
- GitHub Pages for static hosting

## Development status

**Phase 7 deployed; professional portfolio content integrated on `develop`.** The public portfolio presents the owner's approved profile, experience, education, certifications, courses, technologies, and the Signa project. Badges link to the owner's public Google Skills profile. Records preserve provenance and editorial history; project, blog, and research collections publish only entries with `published` status. No research notes are currently published because original source links still need review. Astro generates the site statically. The vulnerability dataset is collected from NVD API 2.0, CISA KEV, and FIRST EPSS, validated before replacing the last valid file, and rendered with local filters and CVE detail pages. GitHub Pages serves `develop` at <https://ravenstorm23.github.io/santiago-taborda-valencia/>.

## Current capabilities

- Spanish-language professional portfolio routes and owner-approved public contact links
- Markdown-based technical blog
- Separate official certification, course, and badge records
- Published Signa project entry with public source references
- Google Skills profile link for public badges
- Research & Technical Notes route; notes remain unpublished until source review is complete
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

The static output targets `https://ravenstorm23.github.io/santiago-taborda-valencia/` using the `/santiago-taborda-valencia` base path. GitHub Actions validates changes on `main` and `develop`; the Pages workflow builds and deploys `develop`. The CVE refresh workflow is present on `develop`; its schedule and manual trigger become available after that workflow is present on the default branch.

Public professional and project records include provenance, consultation date, verification status, and editorial history. The project collection currently publishes Signa. The blog and research collections have no published entries. Public queries return only schema-validated records at `published`; certifications, courses, and badges remain separate data entities. Public badges are available through the Google Skills profile link. Blog filters run locally in the browser. CVE intelligence is separate from editorial content; automated source updates never create blog articles. CVSS, CISA KEV and EPSS remain distinct fields with source dates. Editorial history and build checks validate the required review sequence. This records workflow integrity in Git and at build time; it does not authenticate contributors with source access.

## License

No license has been selected yet.
