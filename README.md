# A2B NEXUS — Intelligent Restaurant, Retail & Multi-State Centralized Operations Management System

> **Note:** All branch records, metrics, financial figures, and transactions in this application are fictional **DEMO DATA** for technical assessment demonstration purposes only.

**Tagline:** *One Network. Every Branch. Complete Control.*

## Overview

A2B NEXUS is a frontend-only enterprise restaurant and retail management demonstration platform built for Adyar Ananda Bhavan (A2B), unifying central multi-state oversight across 5 South Indian states (8 simulated branches) with branch-level operational control.

## Tech Stack

- **Core:** React 18, Vite, Tailwind CSS, React Router, Lucide React, Recharts
- **3D Visualization:** Three.js, React Three Fiber, `@react-three/drei`
- **State & Persistence:** React Context + `useReducer` + `localStorage`
- **Report Exports:** `jsPDF`, `jspdf-autotable`, `xlsx`, CSV Blob downloads
- **Utilities:** `date-fns`, `react-hot-toast`

## Key Capabilities

- **Central Network Management:** Network Command Centre, Interactive South India SVG Branch Map, Multi-Branch Comparison, Centralized Inventory & Branch Pricing, Cross-Branch Stock Transfers (with negative-stock prevention), and Consolidated Reports.
- **Branch Operations:** Branch Executive Dashboard, POS & Billing (with weight-based kg/grams sweets billing & PDF receipts), Customer & Queue Management, 15-Table Floor Management, Kitchen Display System (KDS), Sweets (FEFO), Food & Recipes, Inventory & Expiry, Employee Attendance & Working Hours, and an **Interactive 3D Virtual A2B Branch**.
- **Business Intelligence & Admin:** Rule-based Business Insights & SMA Demand Estimates, 14 Report Templates (PDF/Excel/CSV), End-of-Day Closing, Centralized Notifications, and Settings & Audit Logs.

## Running Locally

```bash
npm install
npm run dev
```
