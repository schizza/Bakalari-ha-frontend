import { css } from "lit";

/**
 * Styles for Bakaláři – Absence card.
 * Keep in sync with the structure in `bakalari-absence.ts`.
 */
export default css`
  :host {
    display: block;
    --abs-ok: var(--success-color, #2e7d32);
    --abs-warn: var(--warning-color, #f9a825);
    --abs-over: var(--error-color, #c62828);
    --abs-muted: var(--secondary-text-color);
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
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 4px 16px;
    align-items: center;
  }

  .pct {
    font-size: 2rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: -0.5px;
    color: var(--primary-text-color);
    font-variant-numeric: tabular-nums;
    grid-row: span 2;
    align-self: center;
    min-width: 5.2ch;
  }

  .summary.none {
    grid-template-rows: auto;
    align-items: center;
  }

  .pct.none {
    color: var(--abs-muted);
    font-size: 1.6rem;
    grid-row: auto;
  }

  .summary.ok .pct {
    color: var(--abs-ok);
  }

  .summary.warn .pct {
    color: var(--abs-warn);
  }

  .summary.over .pct {
    color: var(--abs-over);
  }

  .bar {
    position: relative;
    height: 8px;
    border-radius: 999px;
    background: color-mix(in oklab, var(--primary-text-color) 10%, transparent);
    overflow: visible;
  }

  .bar .fill {
    position: absolute;
    inset: 0 auto 0 0;
    border-radius: 999px;
    background: var(--abs-ok);
    transition: width 240ms ease;
  }

  .summary.warn .bar .fill,
  .subject.warn .bar .fill {
    background: var(--abs-warn);
  }

  .summary.over .bar .fill,
  .subject.over .bar .fill {
    background: var(--abs-over);
  }

  .bar .marker {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 2px;
    margin-left: -1px;
    border-radius: 1px;
    background: var(--primary-text-color);
    opacity: 0.6;
  }

  .sub {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
    align-items: baseline;
  }

  .sub strong {
    color: var(--primary-text-color);
    font-weight: 600;
  }

  /* ---------- Counter chips ---------- */
  .chips {
    display: flex;
    flex-wrap: wrap;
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

  .chip.good:not(.zero) {
    border-color: color-mix(in oklab, var(--abs-ok) 55%, transparent);
    background: color-mix(in oklab, var(--abs-ok) 12%, transparent);
  }

  .chip.warn:not(.zero) {
    border-color: color-mix(in oklab, var(--abs-warn) 65%, transparent);
    background: color-mix(in oklab, var(--abs-warn) 16%, transparent);
  }

  .chip.bad:not(.zero) {
    border-color: color-mix(in oklab, var(--abs-over) 55%, transparent);
    background: color-mix(in oklab, var(--abs-over) 14%, transparent);
  }

  /* ---------- Sections ---------- */
  .section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .section-head {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    user-select: none;
    color: var(--primary-text-color);
    font-weight: 600;
    font-size: 1rem;
  }

  .section-head .count {
    color: var(--secondary-text-color);
    font-weight: 400;
    font-size: 0.9rem;
  }

  .section-head .caret {
    margin-left: auto;
    color: var(--secondary-text-color);
    font-size: 0.9rem;
    transition: transform 160ms ease;
  }

  .section.open .section-head .caret {
    transform: rotate(90deg);
  }

  .section-body {
    display: none;
    flex-direction: column;
    gap: 6px;
  }

  .section.open .section-body {
    display: flex;
  }

  /* ---------- Subjects ---------- */
  .subject {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px 10px;
    padding: 8px 10px;
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    background: var(--card-background-color);
  }

  .subject.over {
    border-color: color-mix(in oklab, var(--abs-over) 55%, transparent);
    background: color-mix(in oklab, var(--abs-over) 8%, transparent);
  }

  .subject.warn {
    border-color: color-mix(in oklab, var(--abs-warn) 60%, transparent);
  }

  .subject .name {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .subject .spct {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    text-align: right;
  }

  .subject.over .spct {
    color: var(--abs-over);
  }

  .subject.warn .spct {
    color: var(--abs-warn);
  }

  .subject .bar {
    grid-column: 1 / -1;
    height: 6px;
  }

  .subject .bar .marker {
    top: -3px;
    bottom: -3px;
  }

  .subject .meta {
    grid-column: 1 / -1;
    color: var(--secondary-text-color);
    font-size: 0.82rem;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
  }

  /* ---------- Days ---------- */
  .day {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    background: var(--card-background-color);
  }

  .day .date {
    flex: 0 0 auto;
    min-width: 7ch;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .day .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    flex: 1 1 auto;
    min-width: 0;
  }

  .tag {
    font-size: 0.78rem;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    color: var(--secondary-text-color);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .tag.good {
    border-color: color-mix(in oklab, var(--abs-ok) 55%, transparent);
    color: var(--primary-text-color);
  }

  .tag.warn {
    border-color: color-mix(in oklab, var(--abs-warn) 70%, transparent);
    color: var(--primary-text-color);
  }

  .tag.bad {
    border-color: color-mix(in oklab, var(--abs-over) 60%, transparent);
    background: color-mix(in oklab, var(--abs-over) 12%, transparent);
    color: var(--primary-text-color);
  }

  .more {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    padding: 2px 0 0;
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
    color: var(--abs-warn);
  }
`;
