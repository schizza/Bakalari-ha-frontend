import { css } from "lit";

/**
 * Styles for Bakaláři – Předměty a učitelé card.
 * Keep in sync with the structure in `bakalari-subjects.ts`.
 */
export default css`
  :host {
    display: block;
    --sub-accent: var(--primary-color, #03a9f4);
    --sub-warn: var(--warning-color, #f9a825);
    --sub-muted: var(--secondary-text-color);
  }

  ha-card {
    overflow: hidden;
  }

  /* Slotted header of ha-card with the view toggle on the right. */
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
  }

  .card-header .title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .wrap {
    padding: 12px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .card-header + .wrap {
    padding-top: 0;
  }

  .error,
  .empty {
    color: var(--secondary-text-color);
    padding: 4px 0;
  }

  .error {
    color: var(--error-color, #c62828);
  }

  /* ---------- Segmented toggle ---------- */
  .seg {
    display: inline-flex;
    flex: 0 0 auto;
    padding: 3px;
    border-radius: 999px;
    background: color-mix(in oklab, var(--primary-text-color) 8%, transparent);
    font-size: 0.85rem;
    line-height: 1;
  }

  .seg button {
    appearance: none;
    border: 0;
    height: 32px;
    padding: 0 14px;
    border-radius: 999px;
    background: transparent;
    color: var(--secondary-text-color);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
    letter-spacing: 0.1px;
    cursor: pointer;
    transition:
      background 120ms ease,
      color 120ms ease;
  }

  .seg button:hover {
    color: var(--primary-text-color);
  }

  .seg button:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--sub-accent);
  }

  .seg button.active {
    background: var(--card-background-color);
    color: var(--primary-text-color);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);
  }

  /* ---------- Search ---------- */
  .search {
    position: relative;
    display: flex;
    align-items: center;
  }

  .search ha-icon {
    position: absolute;
    left: 10px;
    color: var(--secondary-text-color);
    --mdc-icon-size: 20px;
    pointer-events: none;
  }

  .search input {
    appearance: none;
    -webkit-appearance: none;
    box-sizing: border-box;
    width: 100%;
    height: 38px;
    padding: 0 12px 0 38px;
    border-radius: 10px;
    border: 1px solid var(--divider-color);
    background: var(--card-background-color);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.92rem;
  }

  .search input::placeholder {
    color: var(--secondary-text-color);
    opacity: 0.8;
  }

  .search input:focus-visible {
    outline: none;
    border-color: var(--sub-accent);
    box-shadow: 0 0 0 2px color-mix(in oklab, var(--sub-accent) 35%, transparent);
  }

  .search input::-webkit-search-cancel-button {
    cursor: pointer;
  }

  /* ---------- Rows ---------- */
  .list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .row {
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

  .row.teacher {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .abbr {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 2.6em;
    height: 26px;
    padding: 0 8px;
    box-sizing: border-box;
    border-radius: 8px;
    background: color-mix(in oklab, var(--sub-accent) 12%, transparent);
    color: var(--sub-accent);
    font-family: var(--code-font-family, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.2px;
    white-space: nowrap;
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .name {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sub {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sub .muted {
    font-style: italic;
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 2px;
  }

  .tags .abbr {
    height: 22px;
    font-size: 0.72rem;
  }

  /* ---------- Contacts ---------- */
  .contacts {
    display: flex;
    align-items: center;
    gap: 2px;
    flex: 0 0 auto;
  }

  .contact {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 999px;
    color: var(--secondary-text-color);
    text-decoration: none;
    --mdc-icon-size: 20px;
    transition:
      background 120ms ease,
      color 120ms ease;
  }

  .contact:hover {
    background: color-mix(in oklab, var(--sub-accent) 12%, transparent);
    color: var(--sub-accent);
  }

  .contact:active {
    background: color-mix(in oklab, var(--sub-accent) 20%, transparent);
  }

  .contact:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--sub-accent);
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
    color: var(--sub-warn);
  }
`;
