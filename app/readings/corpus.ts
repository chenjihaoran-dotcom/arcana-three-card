export type Topic = "关系" | "选择" | "事业" | "学业" | "财务";
export type CardNotes = Record<string, [string, string]>;

export function cardNotes(source: string): CardNotes {
  const result: CardNotes = {};
  for (const line of source.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [name, up, down] = line.split("|");
    result[name] = [up, down];
  }
  return result;
}
