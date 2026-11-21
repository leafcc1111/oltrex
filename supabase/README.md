# OLTREX Supabase Database Schema & Migration Guide

This directory contains the production-ready PostgreSQL schema migrations for OLTREX.

## Migration Files

- `migrations/20261121000000_oltrex_master_schema.sql`:
  - **Accounts & Multi-Profile Architecture**: `accounts`, `homeowner_profiles`, `contractor_profiles`, and public sanitized view `contractor_directory`.
  - **Projects & Planning**: `projects` table with spatial JSONB, budget, currency, and marketplace status.
  - **Quotations**: `quotations` table with line-item JSONB, contractor proposals, status management, and unique project/contractor constraint.
  - **Atomic Single-Winner Acceptance**: `accept_quotation()` PL/pgSQL function preventing multi-winner race conditions.
  - **Milestones**: `milestones` with due dates, progress tracking, and contractor update permissions.
  - **Team & Labour Management**: `team_members` and `labour_payments` tracking wage rates and wage history.
  - **Dedicated Financial Management**: `budget_allocations`, `supplier_orders`, and `financial_transactions` ledger.
  - **Row Level Security (RLS)**: Comprehensive security policies for all private tables.

## How to Apply via Supabase Dashboard

1. Log in to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Select your project: `oltrex-dev`.
3. Open the **SQL Editor** from the left navigation.
4. Click **New Query**.
5. Copy and paste the entire contents of `migrations/20261121000000_oltrex_master_schema.sql`.
6. Click **Run**.
7. Confirm that all tables, views, and functions are created without errors.
