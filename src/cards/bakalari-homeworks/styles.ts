import { css } from "lit";

/**
 * Styles for Bakaláři – Úkoly card.
 * Keep in sync with the structure in `bakalari-homeworks.ts`.
 */
export default css`
  :host {
    display: block;
    --hw-accent: var(--primary-color, #03a9f4);
    --hw-ok: var(--success-color, #2e7d32);
    --hw-warn: var(--warning-color, #f9a825);
    --hw-over: var(--error-color, #c62828);
    --hw-muted: var(--secondary-text-color);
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
    border-color: color-mix(in oklab, var(--hw-accent) 55%, transparent);
    background: color-mix(in oklab, var(--hw-accent) 12%, transparent);
  }

  .chip.bad:not(.zero) {
    border-color: color-mix(in oklab, var(--hw-over) 55%, transparent);
    background: color-mix(in oklab, var(--hw-over) 14%, transparent);
  }

  .chip.warn:not(.zero) {
    border-color: color-mix(in oklab, var(--hw-warn) 65%, transparent);
    background: color-mix(in oklab, var(--hw-warn) 16%, transparent);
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
    color: var(--primary-text-color);
    font-weight: 600;
    font-size: 0.95rem;
  }

  .group-head .count {
    color: var(--secondary-text-color);
    font-weight: 400;
    font-size: 0.85rem;
  }

  .group-head.overdue {
    color: var(--hw-over);
  }

  .group-head.today {
    color: var(--hw-warn);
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
  }

  .body {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .item.overdue {
    border-color: color-mix(in oklab, var(--hw-over) 55%, transparent);
    background: color-mix(in oklab, var(--hw-over) 8%, transparent);
  }

  .item.today {
    border-color: color-mix(in oklab, var(--hw-warn) 60%, transparent);
  }

  .item.finished,
  .item.closed {
    opacity: 0.72;
  }

  .item.done {
    opacity: 0.85;
  }

  .item.closed {
    background: color-mix(in oklab, var(--primary-text-color) 5%, transparent);
    border-style: dashed;
  }

  .item.finished .content,
  .item.closed .content {
    text-decoration: line-through;
    color: var(--secondary-text-color);
  }

  .item.closed .subject {
    color: var(--secondary-text-color);
  }

  .check {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    margin-top: 1px;
  }

  .check input {
    width: 20px;
    height: 20px;
    margin: 0;
    cursor: pointer;
    accent-color: var(--hw-accent);
  }

  .check input:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .check .icon {
    width: 18px;
    height: 18px;
    color: var(--hw-accent);
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
    min-width: 0;
  }

  .subject {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .due {
    margin-left: auto;
    color: var(--secondary-text-color);
    font-size: 0.82rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .item.overdue .due {
    color: var(--hw-over);
    font-weight: 600;
  }

  .item.today .due,
  .item.tomorrow .due {
    color: var(--hw-warn);
    font-weight: 600;
  }

  .content {
    color: var(--primary-text-color);
    font-size: 0.92rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .content a {
    color: var(--hw-accent);
  }

  .notice {
    color: var(--secondary-text-color);
    font-style: italic;
    font-size: 0.85rem;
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

  .tag.new {
    border-color: color-mix(in oklab, var(--hw-accent) 60%, transparent);
    background: color-mix(in oklab, var(--hw-accent) 14%, transparent);
    color: var(--primary-text-color);
  }

  .tag.done {
    border-color: color-mix(in oklab, var(--hw-ok) 55%, transparent);
    color: var(--primary-text-color);
  }

  .tag.closed {
    border-style: dashed;
  }

  .attachments {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 8px;
    color: var(--secondary-text-color);
    font-size: 0.8rem;
  }

  .attachments .file {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .more {
    color: var(--secondary-text-color);
    font-size: 0.85rem;
    padding: 2px 0 0;
    cursor: pointer;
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
    color: var(--hw-warn);
  }
`;
