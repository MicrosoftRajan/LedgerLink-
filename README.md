# DodgeAI — SAP O2C Graph Builder

This repo contains the provided dataset (`sap-o2c-data 2/`) plus a starter script that converts the partitioned **JSONL** tables into a graph structure you can visualize in the **React Flow** UI (`frontend/`) or analyze with NetworkX.

## Project workflow (phases)

We built this in clear phases so data, visualization, and chat stay aligned.

| Phase | What we built | Where it lives |
|-------|----------------|----------------|
| **1 — Data & modeling** | Ingest JSONL folders (orders, deliveries, billing, journal AR, payments, products). Define **nodes** (Customer, SalesOrder, Delivery, Billing, Journal, Payment, …) and **edges** (PLACED, FULFILLED_BY, BILLED_AS, POSTED_TO_AR, CLEARS, …). | `sap-o2c-data 2/`, logic in `scripts/o2c_build_graph.py` |
| **2 — Graph export** | Stream partitions, dedupe nodes/edges, write a single **React-friendly** `{ nodes, links }` JSON. Optional NetworkX GraphML. | `scripts/o2c_build_graph.py` → `graph/o2c-graph.json` or `frontend/public/o2c-graph.json` |
| **3 — Graph UI** | **React Flow** + **d3-force** layout: pan/zoom, custom nodes, neighbor dimming, **focus neighborhood** on a selected node, flow-focused edge filtering for readability. | `frontend/` (`GraphPanel.tsx`, `EntityNode.tsx`, `layoutGraph.ts`) |
| **4 — Chat (client-side)** | Welcome copy, **trace billing/invoice** by ID (walks edges on the loaded graph), lightweight **guardrail** for off-topic questions. Future step: FastAPI + Gemini with server-side key. | `frontend/src/App.tsx` |
| **5 — Docs & packaging** | Prompt/workflow notes for submission. | `docs/PROMPT_AND_WORKFLOW.md`, optional `DodgeAI-Prompt-and-Workflow.zip` |

**End-to-end flow:** raw JSONL → Python graph builder → `o2c-graph.json` → Vite loads it → React Flow renders → user explores or chats to trace a billing document.

## What the script builds

It emits a single file: `graph/o2c-graph.json` shaped like:

```json
{ "nodes": [...], "links": [...] }
```

Key relationships inferred from the dataset:

- `Customer (soldToParty)` → `SalesOrder (salesOrder)` via **PLACED**
- `SalesOrder` → `SalesOrderItem (salesOrder + salesOrderItem)` via **HAS_ITEM**
- `SalesOrderItem` → `Product (material)` via **MATERIAL**
- `SalesOrder` → `Delivery (deliveryDocument)` via **FULFILLED_BY** (through `outbound_delivery_items.referenceSdDocument`)
- `Delivery` → `BillingDocument (billingDocument)` via **BILLED_AS** (through `billing_document_items.referenceSdDocument`)
- `BillingDocument` → `JournalEntryItemAR` via **POSTED_TO_AR** (through `journal_entry_items_accounts_receivable.referenceDocument`)
- `Payment` → `JournalEntryItemAR` via **CLEARS** (through `payments_accounts_receivable.clearingAccountingDocument`)

## Quickstart

Create a venv and install deps:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Build the graph:

```bash
python scripts/o2c_build_graph.py
```

For a quick demo (faster, smaller output):

```bash
python scripts/o2c_build_graph.py --max-rows-per-folder 500
```

Optionally also write GraphML (for Gephi / NetworkX tooling):

```bash
python scripts/o2c_build_graph.py --networkx
```

## Output

- `graph/o2c-graph.json`: React-friendly graph
- `graph/o2c-graph.graphml`: (optional) GraphML export

## Graph UI (React Flow)

The `frontend` app loads `public/o2c-graph.json` (force-directed layout via **d3-force**), supports **node selection**, **metadata inspection**, **edge highlighting**, and **2-hop neighborhood focus**.

```bash
# Refresh the bundled graph used by Vite (optional size cap)
python scripts/o2c_build_graph.py --max-rows-per-folder 120 --out-dir frontend/public

cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

