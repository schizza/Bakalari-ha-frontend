import { css } from "lit";

/**
 * Styles for Bakaláři – Výchovná opatření card.
 * Keep in sync with the structure in `bakalari-measures.ts`.
 */
export default css`
  :host {
    display: block;
    --msr-accent: var(--primary-color, #03a9f4);
    --msr-ok: var(--success-color, #2e7d32);
    --msr-warn: var(--warning-color, #f9a825);
    --msr-over: var(--error-color, #c62828);
    --msr-muted: var(--secondary-text-color);
  }

  ha-card {
    overflow: hidden;
  }

  .wrap {
    padding: 12px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .error,
  .empty {
    color: var(--secondary-text-color);
    padding: 4px 0;
  }

  .error {
    color: var(--error-color, #c62828);
  }

  /* ---------- Empty state ---------- */
  .empty-state {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 0;
  }

  .empty-state .icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    flex: 0 0 auto;
    color: var(--msr-ok);
    background: color-mix(in oklab, var(--msr-ok) 12%, transparent);
    --mdc-icon-size: 22px;
  }

  .empty-state .title {
    font-weight: 600;
  }

  .empty-state .sub {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
  }

  /* ---------- Summary ---------- */
  .summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    background: var(--card-background-color);
    color: var(--primary-text-color);
    font-size: 0.9rem;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .chip ha-icon {
    --mdc-icon-size: 16px;
  }

  .chip .label {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
  }

  .chip.zero {
    opacity: 0.55;
  }

  .chip.good ha-icon {
    color: var(--msr-ok);
  }

  .chip.bad ha-icon {
    color: var(--msr-over);
  }

  .chip.good:not(.zero) {
    border-color: color-mix(in oklab, var(--msr-ok) 55%, transparent);
    background: color-mix(in oklab, var(--msr-ok) 12%, transparent);
  }

  .chip.bad:not(.zero) {
    border-color: color-mix(in oklab, var(--msr-over) 55%, transparent);
    background: color-mix(in oklab, var(--msr-over) 14%, transparent);
  }

  /* ---------- Groups ---------- */
  .group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .group-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    color: var(--secondary-text-color);
    font-weight: 600;
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .group-head .count {
    font-weight: 400;
    text-transform: none;
    letter-spacing: 0;
    font-size: 0.8rem;
    margin-left: auto;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .items {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  /* ---------- Items ---------- */
  .item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 8px 10px;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    background: var(--card-background-color);
  }

  .kind {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    flex: 0 0 auto;
    --mdc-icon-size: 20px;
  }

  .item.praise .kind {
    color: var(--msr-ok);
    background: color-mix(in oklab, var(--msr-ok) 12%, transparent);
  }

  .item.reprimand .kind {
    color: var(--msr-over);
    background: color-mix(in oklab, var(--msr-over) 12%, transparent);
  }

  .item.reprimand {
    border-color: color-mix(in oklab, var(--msr-over) 35%, transparent);
  }

  .body {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
    min-width: 0;
  }

  .type {
    font-weight: 600;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .date {
    margin-left: auto;
    color: var(--secondary-text-color);
    font-size: 0.82rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    color: var(--secondary-text-color);
    font-size: 0.8rem;
  }

  .tag {
    font-size: 0.74rem;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    color: var(--secondary-text-color);
    white-space: nowrap;
    line-height: 1.3;
  }

  .text {
    color: var(--primary-text-color);
    font-size: 0.92rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
    white-space: pre-line;
    cursor: pointer;
    border-radius: 6px;
    margin: 0 -4px;
    padding: 0 4px;
    transition: background 120ms ease;
  }

  .text.clamped {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .text:hover {
    background: color-mix(in oklab, var(--primary-text-color) 4%, transparent);
  }

  .text:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--msr-accent);
  }

  .more {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    padding: 2px 0 0;
    cursor: pointer;
  }

  .more:hover {
    color: var(--primary-text-color);
  }

  /* ---------- Footer ---------- */
  .foot {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: center;
    color: var(--secondary-text-color);
    font-size: 0.78rem;
  }
`;
