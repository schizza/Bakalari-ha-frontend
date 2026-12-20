import { css } from "lit";

/**
 * Styles for Bakaláři – Vysvědčení card.
 * Keep in sync with the structure in `bakalari-certificates.ts`.
 */
export default css`
  :host {
    display: block;
    --cert-accent: var(--primary-color, #03a9f4);
    --cert-ok: var(--success-color, #2e7d32);
    --cert-warn: var(--warning-color, #f9a825);
    --cert-over: var(--error-color, #c62828);
    --cert-muted: var(--secondary-text-color);
    --cert-g1: #2e7d32;
    --cert-g2: #558b2f;
    --cert-g3: #f9a825;
    --cert-g4: #ef6c00;
    --cert-g5: #c62828;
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

  /* ---------- Open term notice ---------- */
  .notice {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 10px;
    border: 1px dashed color-mix(in oklab, var(--cert-accent) 55%, transparent);
    background: color-mix(in oklab, var(--cert-accent) 8%, transparent);
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    line-height: 1.3;
  }

  .notice ha-icon {
    --mdc-icon-size: 18px;
    color: var(--cert-accent);
    flex: 0 0 auto;
  }

  /* ---------- Term switcher ---------- */
  .switcher {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
  }

  .nav {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    background: var(--card-background-color);
    color: var(--primary-text-color);
    cursor: pointer;
    padding: 0;
    transition: background 120ms ease;
  }

  .nav ha-icon {
    --mdc-icon-size: 22px;
  }

  .nav:hover:not(:disabled) {
    background: color-mix(in oklab, var(--primary-text-color) 6%, transparent);
  }

  .nav:active:not(:disabled) {
    background: color-mix(in oklab, var(--primary-text-color) 10%, transparent);
  }

  .nav:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--cert-accent);
  }

  .nav:disabled {
    cursor: default;
    opacity: 0.35;
  }

  .term {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 0;
    text-align: center;
  }

  .term .label {
    font-weight: 700;
    font-size: 1.02rem;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
    font-variant-numeric: tabular-nums;
  }

  .term .sub {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--secondary-text-color);
    font-size: 0.8rem;
    line-height: 1.2;
    min-width: 0;
  }

  .term .sub .text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tag {
    font-size: 0.72rem;
    padding: 1px 7px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    color: var(--secondary-text-color);
    white-space: nowrap;
    line-height: 1.3;
  }

  .tag.warn {
    border-color: color-mix(in oklab, var(--cert-warn) 65%, transparent);
    background: color-mix(in oklab, var(--cert-warn) 16%, transparent);
    color: var(--primary-text-color);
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
    max-width: 100%;
  }

  .chip .label {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
  }

  .chip strong {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .chip.zero {
    opacity: 0.55;
  }

  .chip.accent {
    border-color: color-mix(in oklab, var(--cert-accent) 55%, transparent);
    background: color-mix(in oklab, var(--cert-accent) 12%, transparent);
  }

  .chip.good {
    border-color: color-mix(in oklab, var(--cert-ok) 55%, transparent);
    background: color-mix(in oklab, var(--cert-ok) 12%, transparent);
  }

  .chip.bad:not(.zero) {
    border-color: color-mix(in oklab, var(--cert-over) 55%, transparent);
    background: color-mix(in oklab, var(--cert-over) 14%, transparent);
  }

  /* ---------- Trend ---------- */
  .trend {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .trend-head {
    color: var(--secondary-text-color);
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .bars {
    display: flex;
    align-items: stretch;
    gap: 4px;
    overflow-x: auto;
    padding-bottom: 2px;
    scrollbar-width: thin;
  }

  .bar {
    flex: 1 1 0;
    min-width: 36px;
    max-width: 72px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 4px 2px 2px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    transition: background 120ms ease;
  }

  .bar:hover,
  .bar:focus-visible {
    background: color-mix(in oklab, var(--primary-text-color) 5%, transparent);
    outline: none;
  }

  .bar:focus-visible {
    box-shadow: 0 0 0 2px var(--cert-accent);
  }

  .bar .col {
    position: relative;
    width: 100%;
    height: 48px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .bar .fill {
    width: min(100%, 22px);
    height: calc(var(--level, 0.5) * 100%);
    min-height: 4px;
    border-radius: 6px 6px 3px 3px;
    background: var(--bar-color, var(--cert-accent));
    opacity: 0.55;
    transition:
      opacity 120ms ease,
      height 160ms ease;
  }

  .bar.selected .fill {
    opacity: 1;
    box-shadow: 0 0 0 2px color-mix(in oklab, var(--bar-color, var(--cert-accent)) 35%, transparent);
  }

  .bar .avg {
    font-size: 0.74rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--secondary-text-color);
    line-height: 1.1;
  }

  .bar.selected .avg {
    color: var(--primary-text-color);
  }

  .bar .ax {
    font-size: 0.68rem;
    color: var(--secondary-text-color);
    white-space: nowrap;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }

  .bar.selected .ax {
    color: var(--primary-text-color);
    font-weight: 600;
  }

  /* ---------- Marks grid ---------- */
  .marks {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  @container (min-width: 480px) {
    .marks.auto {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @container (min-width: 680px) {
    .marks.auto {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  @container (min-width: 900px) {
    .marks.auto {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
  }

  .marks.fixed {
    grid-template-columns: repeat(var(--cert-columns, 2), minmax(0, 1fr));
  }

  .tile {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    min-height: 44px;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    background: var(--card-background-color);
    min-width: 0;
  }

  .tile.behaviour {
    border-style: dashed;
  }

  .tile .subject {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .tile .name {
    font-weight: 600;
    font-size: 0.9rem;
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tile .abbr {
    color: var(--secondary-text-color);
    font-size: 0.74rem;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 2em;
    max-width: 9em;
    padding: 2px 8px;
    border-radius: 8px;
    border: 1px solid var(--divider-color);
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    color: var(--primary-text-color);
    font-weight: 800;
    font-size: 1rem;
    line-height: 1.4;
    letter-spacing: 0.3px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mark.text {
    font-weight: 600;
    font-size: 0.8rem;
    color: var(--secondary-text-color);
  }

  .mark.grade-1 {
    background: color-mix(in oklab, var(--cert-g1) 20%, transparent);
    border-color: color-mix(in oklab, var(--cert-g1) 30%, transparent);
  }

  .mark.grade-2 {
    background: color-mix(in oklab, var(--cert-g2) 20%, transparent);
    border-color: color-mix(in oklab, var(--cert-g2) 30%, transparent);
  }

  .mark.grade-3 {
    background: color-mix(in oklab, var(--cert-g3) 20%, transparent);
    border-color: color-mix(in oklab, var(--cert-g3) 30%, transparent);
  }

  .mark.grade-4 {
    background: color-mix(in oklab, var(--cert-g4) 20%, transparent);
    border-color: color-mix(in oklab, var(--cert-g4) 30%, transparent);
  }

  .mark.grade-5 {
    background: color-mix(in oklab, var(--cert-g5) 20%, transparent);
    border-color: color-mix(in oklab, var(--cert-g5) 30%, transparent);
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
