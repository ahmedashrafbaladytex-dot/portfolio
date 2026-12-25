# Embroidery Planner Implementation Plan

**Goal:** a daily embroidery plan from Supabase data, shown on an Arabic page.
**Architecture:** `core.py` (pure rules + CP-SAT) ← `store.py` (Supabase REST or local sample JSON) ← `server.py` (stdlib HTTP + static page).
**Tech Stack:** Python 3.10+, ortools, stdlib, PostgreSQL. **Execution:** native, in session.
**Spec:** `docs/superpowers/specs/2026-12-25-embroidery-planner-design.md`

## Review Focus
- Already overdue order: still scheduled, reported late.
- All SKU numbers missing (fresh Supabase): empty plan with reasons, no crash.
- Pin to a machine that cannot take the motif: excluded with reason.
- Reused order code: refused, never overwrites.
- More than 1000 open orders in Supabase: all pages read.

## Tasks
- [x] **1. Rules and solver** – `planner/core.py`, `tests/test_core.py`. `usable_heads(machine, sku) -> int`; `build_plan(data, start: date, days_off: set[int], time_limit: float) -> dict`.
- [x] **2. Schema and storage** – `planner/schema.sql`, `seed.sql`, `sample.json`, `store.py`, `tests/test_store.py`. `load()`, `insert(table, row)`, `update(table, key, changes)`; `clean(table, row, partial)`.
- [x] **3. Server and page** – `planner/server.py`, `public/index.html`, `tests/test_server.py`. `GET /api/data`, `GET /api/plan?start=`, `POST /api/<table>`, `PUT /api/<table>/<key>`.
- [x] **4. Docs** – `planner/README.md`, root `README.md`, `start-windows.bat`.
