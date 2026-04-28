# Project Brief

## Project Overview

**atlas.ai-skeptic** — an open research catalog and visualization tool that maps prominent public voices critical of AI. Users can browse individuals, outlets, institutes, and unions publishing or organizing critical positions on AI, organized by narrative cluster, with documented affiliations, funding sources, and citations.

The tool's value comes from a strict sourcing rule: every affiliation, funding entry, and reach figure links to a public-record source (official websites, 990 filings, published journalism, or the entity's own statements). The catalog explicitly does *not* score credibility, claim coordination, or characterize positions beyond what the cited sources show.

## Goals

- Provide researchers, journalists, and policy analysts a structured map of the AI-criticism landscape.
- Make the structure of the criticism space visible: who argues what, from what institutional position, with whose funding.
- Surface publicly-documented stakes (financial / institutional interests) as transparency annotations — not "bad faith" labels.
- Stay honest: zero unsourced claims, zero inferred coordination, zero credibility scoring.

## Scope

**In scope**: catalog of entities; cluster taxonomy; narrative claims; timeline of landmark events and activity spans; open-letter overlap network; funding-flow Sankey; global geographic distribution; per-entity detail with citations and stakes annotations.

**Out of scope** (current build): user accounts, contributions UI, server-side persistence, search beyond client-side filter, automated source ingestion.

## Repository Structure

- **Type**: Poly-repo
- **Workspace Tool**: None
- **Workspace Root**: N/A
- **Apps/Services**: Single Vite SPA at repo root
- **Shared Packages**: None

## Git Configuration

- **Repository**: Yes
- **Provider**: GitHub
- **CLI Available**: gh
- **Remote URL**: https://github.com/bencium/aiskeptic.git
- **Default Branch**: main
- **Archive Strategy**: push-and-pr

## Key Stakeholder

- **Bence Csernak** (sole owner/maintainer). Workspace context: Banyan Software training ecosystem; this project is a personal/portfolio research tool, not a Banyan-Software-internal product.
