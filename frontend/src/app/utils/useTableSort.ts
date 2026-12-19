import { useMemo, useState } from "react";

export type SortDirection = "asc" | "desc";
export type SortValue = string | number | null | undefined;

export interface SortState<K extends string> {
  key: K;
  direction: SortDirection;
}

const collator = new Intl.Collator("pt-BR", {
  numeric: true,
  sensitivity: "base",
});

function isEmpty(val: SortValue): boolean {
  return val === null || val === undefined || val === "" || (typeof val === "number" && Number.isNaN(val));
}

function compareValues(a: SortValue, b: SortValue, direction: SortDirection): number {
  const aEmpty = isEmpty(a);
  const bEmpty = isEmpty(b);
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  let diff: number;
  if (typeof a === "number" && typeof b === "number") {
    diff = a - b;
  } else {
    diff = collator.compare(String(a), String(b));
  }
  return direction === "asc" ? diff : -diff;
}

/**
 * Converte data brasileira (dd/mm/aaaa) + hora opcional (hh:mm) em timestamp numérico
 * para ordenação cronológica correta.
 */
export function parseBrDateTime(data?: string | null, hora?: string | null): number | null {
  if (!data) return null;
  const parts = data.split("/");
  if (parts.length !== 3) {
    const ts = Date.parse(data);
    return Number.isNaN(ts) ? null : ts;
  }
  const [dd, mm, yyyy] = parts.map(Number);
  if (!dd || !mm || !yyyy) return null;
  const [hh = 0, min = 0] = (hora ?? "").split(":").map(Number);
  return new Date(yyyy, mm - 1, dd, hh || 0, min || 0).getTime();
}

export function useTableSort<T, K extends string>(
  items: T[],
  getValue: (item: T, key: K) => SortValue,
  initialSort: SortState<K> | null = null
) {
  const [sort, setSort] = useState<SortState<K> | null>(initialSort);

  const toggleSort = (key: K) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, direction: "asc" };
      if (prev.direction === "asc") return { key, direction: "desc" };
      return null;
    });
  };

  const sortedItems = useMemo(() => {
    if (!sort) return items;
    const { key, direction } = sort;
    return items
      .map((item, index) => ({ item, index, value: getValue(item, key) }))
      .sort((a, b) => {
        const cmp = compareValues(a.value, b.value, direction);
        return cmp !== 0 ? cmp : a.index - b.index;
      })
      .map((entry) => entry.item);
  }, [items, sort, getValue]);

  return {
    sortedItems,
    sort,
    toggleSort,
  };
}
