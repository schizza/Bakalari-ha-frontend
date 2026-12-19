import { css } from "lit";

/**
 * Styles for Bakaláři – Přehled card.
 * Keep in sync with the structure in `bakalari-overview.ts`.
 */
export default css`
  :host {
    display: block;
    --ov-accent: var(--primary-color, #03a9f4);
    --ov-ok: var(--success-color, #2e7d32);
    --ov-warn: var(--warning-color, #f9a825);
    --ov-over: var(--error-color, #c62828);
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
    color: var(--error-color, #c62828);
  }

  /* ---------- Tiles ---------- */
  /* 2 x 2 by default, 4 in a row once the card is wide enough; never 3 + 1 */
  .tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  @container (min-width: 560px) {
    .tiles {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  .tile {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 12px;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    background: var(--card-background-color);
    cursor: pointer;
    text-align: left;
    color: inherit;
    font: inherit;
    min-width: 0;
    transition: background 120ms ease;
  }

  .tile:hover,
  .tile:focus-visible {
    background: color-mix(in oklab, var(--primary-text-color) 5%, transparent);
    outline: none;
  }

  .tile:focus-visible {
    box-shadow: 0 0 0 2px var(--ov-accent);
  }

  .tile .label {
    color: var(--secondary-text-color);
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tile .value {
    font-size: 1.7rem;
    font-weight: 700;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.5px;
  }

  :host([compact]) .tile .value {
    font-size: 1.4rem;
  }

  .tile .sub {
    color: var(--secondary-text-color);
    font-size: 0.8rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tile.good .value {
    color: var(--ov-ok);
  }

  .tile.attn .value {
    color: var(--ov-accent);
  }

  .tile.warn .value {
    color: var(--ov-warn);
  }

  .tile.bad .value {
    color: var(--ov-over);
  }

  .tile.bad {
    border-color: color-mix(in oklab, var(--ov-over) 55%, transparent);
    background: color-mix(in oklab, var(--ov-over) 8%, transparent);
  }

  .tile.warn {
    border-color: color-mix(in oklab, var(--ov-warn) 60%, transparent);
  }

  .tile.muted .value {
    color: var(--secondary-text-color);
  }

  /* ---------- Sections ---------- */
  .section {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .section-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-weight: 600;
    font-size: 0.95rem;
  }

  .section-head .meta {
    color: var(--secondary-text-color);
    font-weight: 400;
    font-size: 0.85rem;
    margin-left: auto;
    white-space: nowrap;
  }

  /* ---------- Lessons ---------- */
  .lessons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .lesson {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    padding: 4px 9px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    background: var(--card-background-color);
    font-size: 0.85rem;
    line-height: 1.2;
    white-space: nowrap;
  }

  .lesson .n {
    color: var(--secondary-text-color);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }

  .lesson .s {
    font-weight: 600;
  }

  .lesson .r {
    color: var(--secondary-text-color);
    font-size: 0.75rem;
  }

  .lesson.changed {
    border-color: color-mix(in oklab, var(--ov-warn) 70%, transparent);
    background: color-mix(in oklab, var(--ov-warn) 14%, transparent);
  }

  .lesson.cancelled {
    opacity: 0.6;
    text-decoration: line-through;
    border-color: var(--divider-color);
    background: var(--card-background-color);
  }

  .lesson.now {
    border-color: color-mix(in oklab, var(--ov-accent) 70%, transparent);
    background: color-mix(in oklab, var(--ov-accent) 14%, transparent);
  }

  .changes {
    color: var(--secondary-text-color);
    font-size: 0.82rem;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .changes .c {
    color: var(--primary-text-color);
  }

  /* ---------- Homework rows / last mark ---------- */
  .rows {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 8px;
    align-items: baseline;
    padding: 6px 10px;
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    background: var(--card-background-color);
    font-size: 0.88rem;
  }

  .row .subj {
    font-weight: 600;
    white-space: nowrap;
  }

  .row .txt {
    color: var(--primary-text-color);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row .when {
    color: var(--secondary-text-color);
    font-size: 0.8rem;
    white-space: nowrap;
  }

  .row.overdue {
    border-color: color-mix(in oklab, var(--ov-over) 55%, transparent);
    background: color-mix(in oklab, var(--ov-over) 8%, transparent);
  }

  .row.overdue .when {
    color: var(--ov-over);
    font-weight: 600;
  }

  .row.today .when {
    color: var(--ov-warn);
    font-weight: 600;
  }

  .mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 2.2em;
    padding: 2px 8px;
    border-radius: 8px;
    font-weight: 700;
    background: color-mix(in oklab, var(--primary-text-color) 10%, transparent);
    font-variant-numeric: tabular-nums;
  }

  .mark.new {
    background: color-mix(in oklab, var(--ov-accent) 18%, transparent);
    color: var(--ov-accent);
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

  .foot .hint {
    color: var(--ov-warn);
  }
`;
