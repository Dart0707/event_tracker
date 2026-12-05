"use client";

import { useState } from "react";
import {
  CheckIcon,
  CloseIcon,
  PlusIcon,
  SearchIcon,
} from "@/app/components/icons";
import {
  getUstFlairOption,
  UST_FLAIRS,
  type UstFlair,
} from "@/lib/profiles";

type FlairPickerProps = {
  value: UstFlair[];
  onChange: (next: UstFlair[]) => void;
  disabled?: boolean;
  selectionMode?: "multiple" | "single";
  maxFlairs?: number | null;
  label?: string;
  hint?: string;
  emptyText?: string;
  compact?: boolean;
};

export function FlairPicker({
  value,
  onChange,
  disabled = false,
  selectionMode = "multiple",
  maxFlairs = null,
  label = "Colleges",
  hint,
  emptyText,
  compact = false,
}: FlairPickerProps) {
  const [search, setSearch] = useState("");

  const isSingle = selectionMode === "single";
  const hasLimit = !isSingle && typeof maxFlairs === "number" && maxFlairs > 0;
  const canAddMore = isSingle || !hasLimit || value.length < maxFlairs;

  const normalizedQuery = search.trim().toLowerCase();
  const filteredFlairs = UST_FLAIRS.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.value.toLowerCase().includes(normalizedQuery) ||
      item.label.toLowerCase().includes(normalizedQuery)
    );
  });

  function toggleFlair(flair: UstFlair) {
    if (value.includes(flair)) {
      onChange(value.filter((item) => item !== flair));
      return;
    }
    if (isSingle) {
      onChange([flair]);
      return;
    }
    if (hasLimit && value.length >= maxFlairs) return;
    onChange([...value, flair]);
  }

  function removeFlair(flair: UstFlair) {
    onChange(value.filter((item) => item !== flair));
  }

  const counterText = isSingle
    ? value.length > 0
      ? "1 selected"
      : "None selected"
    : hasLimit
      ? `${value.length}/${maxFlairs} selected`
      : value.length === 1
        ? "1 selected"
        : `${value.length} selected`;

  return (
    <div className="form-field form-field--wide">
      <div className="flair-field-header">
        <span>
          {label} {hint && <em>{hint}</em>}
        </span>
        <span
          className={`flair-counter ${hasLimit && !canAddMore ? "flair-counter--full" : ""
            }`}
        >
          {counterText}
        </span>
      </div>

      <div className="flair-selected-box" aria-label={`Selected ${label}`}>
        {value.length > 0 ? (
          <div className="selected-flairs">
            {value.map((item) => {
              const option = getUstFlairOption(item);
              return (
                <span
                  className="flair-badge flair-chip"
                  key={item}
                  title={option ? `UST — ${option.label}` : item}
                >
                  <span className="flair-chip-label">{item}</span>
                  <button
                    aria-label={`Remove ${item} college`}
                    className="flair-chip-remove"
                    disabled={disabled}
                    onClick={() => removeFlair(item)}
                    type="button"
                  >
                    <CloseIcon width={10} height={10} />
                  </button>
                </span>
              );
            })}
          </div>
        ) : (
          <p className="flair-selected-empty">
            {emptyText ??
              (hasLimit
                ? `No colleges selected yet — pick up to ${maxFlairs} UST colleges below.`
                : "No colleges selected yet — choose from the UST colleges below.")}
          </p>
        )}
      </div>

      <div className="flair-picker">
        <div className="flair-picker-controls">
          <div className="flair-search">
            <SearchIcon width={14} height={14} />
            <input
              aria-label="Search UST colleges or acronyms"
              disabled={disabled}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search college or acronym (e.g. CICS, Architecture)..."
              type="text"
              value={search}
            />
            {search && (
              <button
                aria-label="Clear college search"
                className="search-clear"
                onClick={() => setSearch("")}
                type="button"
              >
                <CloseIcon width={12} height={12} />
              </button>
            )}
          </div>
        </div>

        <div
          className={`flair-picker-list ${compact ? "flair-picker-list--compact" : ""
            }`}
        >
          {filteredFlairs.length === 0 ? (
            <div className="flair-picker-empty">
              <p>No UST colleges match &ldquo;{search.trim()}&rdquo;.</p>
              <button
                className="button button--quiet button--sm"
                onClick={() => setSearch("")}
                type="button"
              >
                Reset search
              </button>
            </div>
          ) : (
            filteredFlairs.map((item) => {
              const isSelected = value.includes(item.value);
              const isDisabled = disabled || (!isSelected && !canAddMore);

              return (
                <button
                  aria-pressed={isSelected}
                  className={`flair-option ${isSelected ? "flair-option--selected" : ""
                    }`}
                  disabled={isDisabled}
                  key={item.value}
                  onClick={() => toggleFlair(item.value)}
                  type="button"
                >
                  <span className="flair-option-main">
                    <span className="flair-badge flair-option-badge">
                      {item.value}
                    </span>
                    <span className="flair-option-label">{item.label}</span>
                  </span>
                  <span className="flair-option-action">
                    {isSelected ? (
                      <>
                        <CheckIcon width={12} height={12} />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <PlusIcon width={12} height={12} />
                        <span>Add</span>
                      </>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
