import { css } from "lit";

/**
 * Styles for Bakaláři – Třídní fond card.
 * Keep in sync with the structure in `bakalari-classfund.ts`.
 */
export default css`
  :host {
    display: block;
    --cf-accent: var(--primary-color, #03a9f4);
    --cf-ok: var(--success-color, #2e7d32);
    --cf-warn: var(--warning-color, #f9a825);
    --cf-bad: var(--error-color, #c62828);
    --cf-muted: var(--secondary-text-color);
  }

  ha-card {
    overflow: hidden;
  }

  .wrap {
    padding: 12px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    container-type: inline-size;
  }

  .error,
  .empty {
    color: var(--secondary-text-color);
    padding: 4px 0;
  }

  .error {
    color: var(--cf-bad);
  }

  /* ---------- Hero ---------- */
  .hero {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    background: var(--card-background-color);
  }

  .hero.low {
    border-color: color-mix(in oklab, var(--cf-warn) 65%, transparent);
    background: color-mix(in oklab, var(--cf-warn) 12%, transparent);
  }

  .hero.negative {
    border-color: color-mix(in oklab, var(--cf-bad) 55%, transparent);
    background: color-mix(in oklab, var(--cf-bad) 8%, transparent);
  }

  .hero .top {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
  }

  .label {
    color: var(--secondary-text-color);
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .hero .student {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    margin-left: auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .hero .balance {
    font-size: 2.2rem;
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -0.5px;
    font-variant-numeric: tabular-nums;
    color: var(--primary-text-color);
  }

  .hero .balance.none {
    font-size: 1.3rem;
    font-weight: 500;
    color: var(--secondary-text-color);
  }

  .hero.low .balance {
    color: var(--cf-warn);
  }

  .hero.negative .balance {
    color: var(--cf-bad);
  }

  .chips {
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

  .chip .label {
    font-size: 0.85rem;
    text-transform: none;
    letter-spacing: 0;
  }

  .chip.zero {
    opacity: 0.55;
  }

  .chip.good:not(.zero) {
    border-color: color-mix(in oklab, var(--cf-ok) 55%, transparent);
    background: color-mix(in oklab, var(--cf-ok) 12%, transparent);
  }

  .chip.bad:not(.zero) {
    border-color: color-mix(in oklab, var(--cf-bad) 55%, transparent);
    background: color-mix(in oklab, var(--cf-bad) 14%, transparent);
  }

  .chip.warn {
    border-color: color-mix(in oklab, var(--cf-warn) 65%, transparent);
    background: color-mix(in oklab, var(--cf-warn) 16%, transparent);
    font-weight: 600;
  }

  /* ---------- Items ---------- */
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
    font-size: 0.78rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .group-head .month-balance {
    margin-left: auto;
    font-weight: 600;
    text-transform: none;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
  }

  .group-head .month-balance.plus {
    color: var(--cf-ok);
  }

  .group-head .month-balance.minus {
    color: var(--primary-text-color);
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .item {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    min-height: 36px;
    padding: 8px 10px;
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    background: var(--card-background-color);
  }

  .item .date {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    min-width: 5ch;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .item .desc {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item .amount {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: right;
    white-space: nowrap;
  }

  .item.income .amount {
    color: var(--cf-ok);
  }

  .more {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--secondary-text-color);
    font: inherit;
    font-size: 0.85rem;
    padding: 2px 0 0;
    cursor: pointer;
    text-align: left;
    min-height: 32px;
  }

  .more:hover {
    color: var(--primary-text-color);
  }

  .more:focus-visible {
    outline: none;
    text-decoration: underline;
  }

  /* ---------- Payment info ---------- */
  .payment {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    background: color-mix(in oklab, var(--cf-accent) 5%, transparent);
  }

  .payment .head {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    font-size: 0.95rem;
  }

  .payment .head ha-icon {
    color: var(--cf-accent);
    --mdc-icon-size: 20px;
  }

  .payment .instructions {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    line-height: 1.35;
  }

  .payment .rows {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .prow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 36px;
    align-items: center;
    gap: 8px;
    min-height: 36px;
  }

  @container (min-width: 420px) {
    .prow {
      grid-template-columns: 11rem minmax(0, 1fr) 36px;
    }
  }

  .prow .plabel {
    color: var(--secondary-text-color);
    font-size: 0.8rem;
  }

  .prow .pvalue {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
    user-select: all;
  }

  @container (max-width: 419.98px) {
    .prow .cell {
      display: flex;
      flex-direction: column;
      gap: 1px;
      min-width: 0;
    }
  }

  @container (min-width: 420px) {
    .prow .cell {
      display: contents;
    }
  }

  .copy {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--secondary-text-color);
    cursor: pointer;
    --mdc-icon-size: 20px;
    transition:
      background 120ms ease,
      color 120ms ease;
  }

  .copy:hover {
    background: color-mix(in oklab, var(--cf-accent) 12%, transparent);
    color: var(--cf-accent);
  }

  .copy:active {
    background: color-mix(in oklab, var(--cf-accent) 20%, transparent);
  }

  .copy:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--cf-accent);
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

  .foot .stale {
    color: var(--cf-warn);
  }
`;
