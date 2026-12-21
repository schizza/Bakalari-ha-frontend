import { css } from "lit";

/**
 * Styles for Bakaláři – Akce card.
 * Keep in sync with the structure in `bakalari-events.ts`.
 */
export default css`
  :host {
    display: block;
    --ev-accent: var(--primary-color, #03a9f4);
    --ev-ok: var(--success-color, #2e7d32);
    --ev-warn: var(--warning-color, #f9a825);
    --ev-bad: var(--error-color, #c62828);
    --ev-muted: var(--secondary-text-color);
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

  /* ---------- Next event tile ---------- */
  .next {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid color-mix(in oklab, var(--ev-accent) 55%, transparent);
    background: color-mix(in oklab, var(--ev-accent) 10%, transparent);
    color: inherit;
    font: inherit;
    text-align: left;
    width: 100%;
    box-sizing: border-box;
    cursor: pointer;
  }

  .next:hover,
  .next:focus-visible {
    background: color-mix(in oklab, var(--ev-accent) 16%, transparent);
    outline: none;
  }

  .next:focus-visible {
    box-shadow: 0 0 0 2px var(--ev-accent);
  }

  .next .label {
    display: flex;
    align-items: baseline;
    gap: 8px;
    color: var(--secondary-text-color);
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .next .label .rel {
    margin-left: auto;
    text-transform: none;
    letter-spacing: 0;
    font-weight: 600;
    color: var(--ev-accent);
  }

  .next .title {
    font-weight: 600;
    font-size: 1.05rem;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .next .when {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
  }

  .next .meta {
    margin-top: 2px;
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
    font-size: 0.78rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .group-head.today,
  .group-head.tomorrow {
    color: var(--primary-text-color);
  }

  .group-head .count {
    margin-left: auto;
    font-weight: 400;
    text-transform: none;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
  }

  /* ---------- Items ---------- */
  .item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 8px 10px;
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    background: var(--card-background-color);
    cursor: pointer;
    min-height: 36px;
    box-sizing: border-box;
  }

  .item:hover,
  .item:focus-visible {
    background: color-mix(in oklab, var(--primary-text-color) 5%, transparent);
    outline: none;
  }

  .item:focus-visible {
    box-shadow: 0 0 0 2px var(--ev-accent);
  }

  .item:active {
    background: color-mix(in oklab, var(--primary-text-color) 9%, transparent);
  }

  .item.running {
    border-color: color-mix(in oklab, var(--ev-ok) 50%, transparent);
  }

  .leaf {
    flex: 0 0 auto;
    width: 44px;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 4px 0 5px;
    border-radius: 8px;
    border: 1px solid var(--divider-color);
    background: color-mix(in oklab, var(--primary-text-color) 3%, transparent);
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }

  .item.today .leaf {
    border-color: color-mix(in oklab, var(--ev-accent) 60%, transparent);
    background: color-mix(in oklab, var(--ev-accent) 14%, transparent);
  }

  .leaf .d {
    font-size: 1.25rem;
    font-weight: 700;
  }

  .leaf .m {
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    color: var(--secondary-text-color);
  }

  .leaf .w {
    font-size: 0.68rem;
    color: var(--secondary-text-color);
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

  .title {
    font-weight: 600;
    font-size: 0.95rem;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .when {
    color: var(--secondary-text-color);
    font-size: 0.82rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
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

  .badge.allday {
    border-color: color-mix(in oklab, var(--ev-accent) 50%, transparent);
    background: color-mix(in oklab, var(--ev-accent) 10%, transparent);
    color: var(--primary-text-color);
  }

  .badge.type {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .desc {
    color: var(--primary-text-color);
    font-size: 0.88rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
    white-space: pre-line;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    cursor: pointer;
  }

  .desc.open {
    display: block;
    -webkit-line-clamp: unset;
    overflow: visible;
  }

  .desc .note {
    color: var(--secondary-text-color);
    font-style: italic;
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
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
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
