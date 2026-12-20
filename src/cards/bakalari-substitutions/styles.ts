import { css } from "lit";

/**
 * Styles for Bakaláři – Suplování card.
 * Keep in sync with the structure in `bakalari-substitutions.ts`.
 */
export default css`
  :host {
    display: block;
    --sub-accent: var(--primary-color, #03a9f4);
    --sub-ok: var(--success-color, #2e7d32);
    --sub-warn: var(--warning-color, #f9a825);
    --sub-bad: var(--error-color, #c62828);
    --sub-muted: var(--secondary-text-color);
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

  .chip .label {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
  }

  .chip.zero {
    opacity: 0.55;
  }

  .chip.accent:not(.zero) {
    border-color: color-mix(in oklab, var(--sub-accent) 55%, transparent);
    background: color-mix(in oklab, var(--sub-accent) 12%, transparent);
  }

  .chip.warn:not(.zero) {
    border-color: color-mix(in oklab, var(--sub-warn) 65%, transparent);
    background: color-mix(in oklab, var(--sub-warn) 16%, transparent);
  }

  .chip.bad:not(.zero) {
    border-color: color-mix(in oklab, var(--sub-bad) 55%, transparent);
    background: color-mix(in oklab, var(--sub-bad) 14%, transparent);
  }

  /* ---------- Day groups ---------- */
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

  .group-head.today,
  .group-head.tomorrow {
    color: var(--primary-text-color);
  }

  .group-head .date {
    font-weight: 400;
    text-transform: none;
    letter-spacing: 0;
    color: var(--secondary-text-color);
  }

  .group-head .count {
    margin-left: auto;
    font-weight: 400;
    text-transform: none;
    letter-spacing: 0;
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }

  /* ---------- Items ---------- */
  .item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 8px 10px;
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    background: var(--card-background-color);
    min-height: 36px;
    box-sizing: border-box;
  }

  .item.cancelled {
    border-color: color-mix(in oklab, var(--sub-bad) 45%, transparent);
    background: color-mix(in oklab, var(--sub-bad) 6%, transparent);
  }

  .item.cancelled .subject,
  .item.cancelled .desc {
    text-decoration: line-through;
    color: var(--secondary-text-color);
  }

  .item.added {
    border-color: color-mix(in oklab, var(--sub-ok) 45%, transparent);
  }

  .item.room {
    border-color: color-mix(in oklab, var(--sub-warn) 55%, transparent);
  }

  .when {
    flex: 0 0 auto;
    width: 72px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .when .hours {
    font-weight: 600;
    font-size: 0.92rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-variant-numeric: tabular-nums;
  }

  .when .time {
    color: var(--secondary-text-color);
    font-size: 0.78rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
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
    align-items: center;
    gap: 4px 8px;
    min-width: 0;
  }

  .subject {
    font-weight: 600;
    font-size: 0.95rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    font-size: 0.74rem;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    color: var(--secondary-text-color);
    white-space: nowrap;
    line-height: 1.3;
  }

  .badge.substitution {
    border-color: color-mix(in oklab, var(--sub-accent) 60%, transparent);
    background: color-mix(in oklab, var(--sub-accent) 14%, transparent);
    color: var(--primary-text-color);
  }

  .badge.room {
    border-color: color-mix(in oklab, var(--sub-warn) 65%, transparent);
    background: color-mix(in oklab, var(--sub-warn) 16%, transparent);
    color: var(--primary-text-color);
  }

  .badge.absence {
    border-color: color-mix(in oklab, var(--sub-accent) 40%, transparent);
    background: color-mix(in oklab, var(--sub-accent) 8%, transparent);
  }

  .badge.cancelled {
    border-color: color-mix(in oklab, var(--sub-bad) 55%, transparent);
    background: color-mix(in oklab, var(--sub-bad) 14%, transparent);
    color: var(--primary-text-color);
  }

  .badge.added {
    border-color: color-mix(in oklab, var(--sub-ok) 55%, transparent);
    background: color-mix(in oklab, var(--sub-ok) 14%, transparent);
    color: var(--primary-text-color);
  }

  .desc {
    color: var(--primary-text-color);
    font-size: 0.92rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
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

  .tag .k {
    opacity: 0.75;
  }

  .more {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    padding: 2px 0 0;
    cursor: pointer;
  }

  .more:hover,
  .more:focus-visible {
    color: var(--primary-text-color);
    outline: none;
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
