export type Item = { id: string; name: string };

export function findId(items: Item[], text?: string | null): string | undefined {
  const t = (text ?? "").trim().toLowerCase();
  return t ? items.find((i) => i.name.toLowerCase() === t)?.id : undefined;
}

export function idOrOther(items: Item[], text: string | undefined, idKey: string, otherKey: string): Record<string, string | null> {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return {};
  const id = findId(items, clean);
  return id ? { [idKey]: id, [otherKey]: null } : { [idKey]: null, [otherKey]: clean };
}

export const nameOf = (items: Item[], id?: string | null) => items.find((i) => i.id === id)?.name;
