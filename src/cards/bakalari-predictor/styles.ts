import { css, unsafeCSS } from "lit";
import { GRADE_COLORS } from "../bakalari-grades-all/grade-utils";

/**
 * Styles for Bakaláři – Předvídač card.
 * Keep in sync with the structure in `bakalari-predictor.ts`.
 */
const gradeRules = unsafeCSS(
  Object.entries(GRADE_COLORS)
    .map(
      ([bucket, hex]) => `
  .mark.grade-${bucket} {
    background: color-mix(in oklab, ${hex} 20%, transparent);
    border-color: ${hex}40;
  }
  .mark.grade-${bucket}.predicted {
    background: color-mix(in oklab, ${hex} 8%, transparent);
    border-color: ${hex};
  }`,
    )
    .join("\n"),
);

export default css`
  :host {
    display: block;
    --pr-accent: var(--primary-color, #03a9f4);
    --pr-ok: var(--success-color, #2e7d32);
    --pr-warn: var(--warning-color, #f9a825);
    --pr-bad: var(--error-color, #c62828);
    --pr-on-accent: var(--text-primary-color, #fff);
    --pr-muted: var(--secondary-text-color);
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
    color: var(--pr-bad);
  }

  .note {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
  }

  .note.warn {
    color: var(--pr-warn);
  }

  /* ---------- Form controls ---------- */
  .field {
    position: relative;
    display: inline-flex;
    min-width: 0;
  }

  .field::after {
    content: "";
    position: absolute;
    right: 12px;
    top: 50%;
    width: 6px;
    height: 6px;
    margin-top: -5px;
    border-right: 2px solid var(--secondary-text-color);
    border-bottom: 2px solid var(--secondary-text-color);
    transform: rotate(45deg);
    pointer-events: none;
  }

  .select,
  .input {
    appearance: none;
    -webkit-appearance: none;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: 36px;
    padding: 0 10px;
    border-radius: 10px;
    border: 1px solid var(--divider-color);
    background: var(--card-background-color);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.92rem;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .select {
    padding-right: 30px;
    cursor: pointer;
  }

  .select:hover,
  .input:hover {
    border-color: color-mix(in oklab, var(--primary-text-color) 30%, transparent);
  }

  .select:focus-visible,
  .input:focus-visible {
    outline: none;
    border-color: var(--pr-accent);
    box-shadow: 0 0 0 2px color-mix(in oklab, var(--pr-accent) 35%, transparent);
  }

  .select:disabled,
  .input:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .select option {
    background: var(--card-background-color);
    color: var(--primary-text-color);
  }

  .btn {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--divider-color);
    background: var(--card-background-color);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: background 120ms ease;
  }

  .btn:hover {
    background: color-mix(in oklab, var(--primary-text-color) 6%, transparent);
  }

  .btn:active {
    background: color-mix(in oklab, var(--primary-text-color) 10%, transparent);
  }

  .btn:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--pr-accent);
  }

  .btn:disabled {
    opacity: 0.55;
    cursor: default;
    background: var(--card-background-color);
  }

  .btn.primary {
    background: var(--pr-accent);
    border-color: var(--pr-accent);
    color: var(--pr-on-accent);
  }

  .btn.primary:hover:not(:disabled) {
    background: color-mix(in oklab, var(--pr-accent) 88%, black);
  }

  .btn.primary:disabled {
    background: var(--pr-accent);
  }

  .btn.primary .icon {
    width: 18px;
    height: 18px;
  }

  .btn.ghost {
    border-style: dashed;
    color: var(--secondary-text-color);
    font-weight: 500;
  }

  .btn.icon-btn {
    width: 36px;
    padding: 0;
    color: var(--secondary-text-color);
    --mdc-icon-size: 20px;
  }

  .btn.icon-btn:hover {
    color: var(--pr-bad);
  }

  /* ---------- Subject + current average ---------- */
  .subject {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .subject .field {
    width: 100%;
  }

  .label {
    color: var(--secondary-text-color);
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .current {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    background: var(--card-background-color);
  }

  .current .line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }

  .current .line .value {
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.5px;
    font-variant-numeric: tabular-nums;
  }

  .current .line .value.none {
    font-size: 1.05rem;
    font-weight: 500;
    color: var(--secondary-text-color);
  }

  .current .line .meta {
    color: var(--secondary-text-color);
    font-size: 0.82rem;
    margin-left: auto;
  }

  /* ---------- Mark chips ---------- */
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .mark {
    display: inline-flex;
    align-items: baseline;
    gap: 1px;
    min-width: 2em;
    height: 28px;
    box-sizing: border-box;
    padding: 0 8px;
    border-radius: 9px;
    border: 1px solid var(--divider-color);
    background: color-mix(in oklab, var(--primary-text-color) 8%, transparent);
    color: var(--primary-text-color);
    font-weight: 700;
    font-size: 0.95rem;
    line-height: 26px;
    justify-content: center;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .mark sup {
    font-size: 0.68em;
    font-weight: 600;
    line-height: 1;
    opacity: 0.75;
    margin-left: 2px;
    vertical-align: super;
  }

  .mark.predicted {
    border-style: dashed;
    background: transparent;
  }

  .mark.predicted .tag {
    font-size: 0.66rem;
    font-weight: 600;
    color: var(--secondary-text-color);
    margin-left: 6px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  ${gradeRules}

  /* ---------- Added marks ---------- */
  .rows {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .rows .head {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .rows .head .count {
    color: var(--secondary-text-color);
    font-size: 0.78rem;
  }

  .row {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) 36px;
    gap: 8px;
    align-items: center;
  }

  .row.custom {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) 36px;
  }

  .row .ordinal {
    display: none;
  }

  @container (min-width: 420px) {
    .row {
      grid-template-columns: 24px minmax(0, 1.2fr) minmax(0, 1fr) 36px;
    }
    .row.custom {
      grid-template-columns: 24px minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) 36px;
    }
    .row .ordinal {
      display: block;
      color: var(--secondary-text-color);
      font-size: 0.82rem;
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .actions .primary {
    min-width: 128px;
  }

  .actions .hint {
    color: var(--secondary-text-color);
    font-size: 0.82rem;
  }

  /* ---------- Result ---------- */
  .result {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    background: color-mix(in oklab, var(--primary-text-color) 3%, transparent);
  }

  .result.better {
    border-color: color-mix(in oklab, var(--pr-ok) 55%, transparent);
    background: color-mix(in oklab, var(--pr-ok) 8%, transparent);
  }

  .result.worse {
    border-color: color-mix(in oklab, var(--pr-bad) 50%, transparent);
    background: color-mix(in oklab, var(--pr-bad) 7%, transparent);
  }

  .compare {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
  }

  .compare .col {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .compare .num {
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: -0.5px;
    font-variant-numeric: tabular-nums;
    color: var(--secondary-text-color);
  }

  .compare .num.big {
    font-size: 2.2rem;
    font-weight: 800;
    color: var(--primary-text-color);
  }

  .compare .arrow {
    color: var(--secondary-text-color);
    font-size: 1.4rem;
    line-height: 1;
  }

  .delta {
    display: inline-flex;
    align-items: center;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    font-weight: 700;
    font-size: 0.95rem;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    margin-left: auto;
  }

  .delta.better {
    color: var(--pr-ok);
    border-color: color-mix(in oklab, var(--pr-ok) 55%, transparent);
    background: color-mix(in oklab, var(--pr-ok) 14%, transparent);
  }

  .delta.worse {
    color: var(--pr-bad);
    border-color: color-mix(in oklab, var(--pr-bad) 55%, transparent);
    background: color-mix(in oklab, var(--pr-bad) 12%, transparent);
  }

  .delta.same {
    color: var(--secondary-text-color);
  }

  .result .server {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
  }

  .result .server strong {
    color: var(--primary-text-color);
    font-weight: 600;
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
