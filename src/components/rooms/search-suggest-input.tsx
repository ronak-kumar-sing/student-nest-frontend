"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { searchSuggest, type SearchSuggestion } from "@/lib/api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Input } from "@/components/ui/input";
import {
  RiBuilding2Line,
  RiGraduationCapLine,
  RiMapPinLine,
} from "@remixicon/react";
import { cn } from "@/lib/utils";

export interface SearchSuggestInputProps {
  id: string;
  city?: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  className?: string;
  name?: string;
}

const TYPE_BADGE: Record<SearchSuggestion["type"], string> = {
  locality: "Locality",
  college: "College",
  property: "Listing",
};

function SuggestionIcon({ type }: { type: SearchSuggestion["type"] }) {
  if (type === "college") {
    return <RiGraduationCapLine className="size-4 text-ballpoint shrink-0" aria-hidden="true" />;
  }
  if (type === "property") {
    return <RiBuilding2Line className="size-4 text-ballpoint shrink-0" aria-hidden="true" />;
  }
  return <RiMapPinLine className="size-4 text-ballpoint shrink-0" aria-hidden="true" />;
}

export function SearchSuggestInput({
  id,
  city,
  value,
  onChange,
  placeholder,
  className,
  name,
}: SearchSuggestInputProps) {
  const router = useRouter();
  const listboxId = useId();
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(value);
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const inputValue = isFocused ? draft : value;
  const trimmed = inputValue.trim();
  const debouncedQuery = useDebouncedValue(trimmed, 250);
  const shouldFetch = debouncedQuery.length >= 2;

  const { data: suggestions = [] } = useQuery({
    queryKey: ["search", "suggest", city ?? "", debouncedQuery],
    queryFn: () => searchSuggest(debouncedQuery, city || undefined),
    enabled: isFocused && shouldFetch,
    staleTime: 60 * 1000,
    retry: false,
  });

  const isOpen =
    isFocused &&
    trimmed.length >= 2 &&
    suggestions.length > 0 &&
    dismissedFor !== inputValue;

  const handleSelect = (item: SearchSuggestion) => {
    setActiveIndex(-1);
    setIsFocused(false);
    if (item.type === "property") {
      setDismissedFor(item.label);
      router.push(`/rooms/${item.value}`);
      return;
    }
    const nextText = item.value || item.label;
    setDraft(nextText);
    setDismissedFor(nextText);
    onChange(nextText);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    } else if (e.key === "Escape") {
      e.preventDefault();
      setActiveIndex(-1);
      setDismissedFor(inputValue);
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    }
  };

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={
          isOpen && activeIndex >= 0
            ? `${listboxId}-opt-${activeIndex}`
            : undefined
        }
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={placeholder}
        value={inputValue}
        onFocus={() => {
          setIsFocused(true);
          setDraft(value);
          setDismissedFor(null);
        }}
        onBlur={() => {
          setIsFocused(false);
          setActiveIndex(-1);
        }}
        onChange={(e) => {
          const nextVal = e.target.value;
          setDraft(nextVal);
          setDismissedFor(null);
          setActiveIndex(-1);
          onChange(nextVal);
        }}
        onKeyDown={handleKeyDown}
        className={cn("border-control-border text-caption", className)}
      />

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-sm border border-control-border bg-popover text-popover-foreground shadow-lg divide-y divide-hairline"
        >
          {suggestions.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li
                key={`${item.type}-${item.value}-${idx}`}
                id={`${listboxId}-opt-${idx}`}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(item);
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={cn(
                  "flex items-center justify-between gap-2 px-3 py-2 text-caption cursor-pointer transition-colors",
                  isActive ? "bg-accent text-ink" : "hover:bg-accent/70 text-ink"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <SuggestionIcon type={item.type} />
                  <span className="truncate font-medium">{item.label}</span>
                </span>
                <span className="text-xs text-muted-ink shrink-0">
                  {TYPE_BADGE[item.type]}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
