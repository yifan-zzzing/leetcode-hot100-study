import problems from './problems.json';
export type Status = 'todo' | 'review' | 'mastered';
export type Entry = { status: Status; updatedAt: string; completedOn?: string };
export type StudyState = {
  version: 1;
  startDate: string;
  entries: Record<string, Entry>;
};
export const STORAGE_KEY = 'shiti.hot100.v1';
export const labels: Record<Status, string> = {
  todo: '未开始',
  review: '待复习',
  mastered: '已掌握',
};
export const categories = [...new Set(problems.map((p) => p.category))];
export const minutes = (difficulty: string) =>
  difficulty === 'EASY' ? 20 : difficulty === 'MEDIUM' ? 40 : 60;
export function dateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const d = new Date(`${value}T12:00:00`);
  return (
    Number.isFinite(d.getTime()) &&
    dateKey(d) === value &&
    value >= '2000-01-01' &&
    value <= '2199-12-31'
  );
}
export function addDays(value: string, count: number): string {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + count);
  return dateKey(date);
}
export const batches = categories.flatMap((category) => {
  const list = problems.filter((p) => p.category === category);
  const result: (typeof list)[] = [];
  let current: typeof list = [],
    total = 0;
  for (const p of list) {
    const cost = minutes(p.difficulty);
    if (current.length && total + cost > 60) {
      result.push(current);
      current = [];
      total = 0;
    }
    current.push(p);
    total += cost;
  }
  if (current.length) result.push(current);
  return result;
});
export function schedule(state: StudyState, today = dateKey()) {
  let next = state.startDate;
  return batches.map((items, index) => {
    const complete = items.every(
      (p) =>
        state.entries[p.id]?.status && state.entries[p.id].status !== 'todo',
    );
    const completedDates = items
      .map((p) => state.entries[p.id]?.completedOn)
      .filter((d): d is string => !!d)
      .sort();
    const plannedDate = complete
      ? (completedDates.at(-1) ?? next)
      : [next, today].sort().at(-1)!;
    next = [next, addDays(plannedDate, 1)].sort().at(-1)!;
    return {
      index,
      items,
      complete,
      date: plannedDate,
      minutes: items.reduce((n, p) => n + minutes(p.difficulty), 0),
    };
  });
}
export function parseBackup(raw: string): StudyState {
  if (raw.length > 500_000)
    throw new Error('备份文件过大，请选择从本站导出的进度文件。');
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== 'object') throw new Error('备份内容无效。');
  const d = data as Record<string, unknown>;
  if (
    d.version !== 1 ||
    !validDate(d.startDate) ||
    !d.entries ||
    typeof d.entries !== 'object' ||
    Array.isArray(d.entries)
  )
    throw new Error('备份版本或日期无效，请选择本站导出的 JSON 文件。');
  const entries: StudyState['entries'] = {};
  const ids = new Set(problems.map((p) => String(p.id)));
  for (const [id, rawEntry] of Object.entries(d.entries)) {
    if (!ids.has(id) || !rawEntry || typeof rawEntry !== 'object')
      throw new Error('备份包含无法识别的题目记录。');
    const e = rawEntry as Record<string, unknown>;
    if (
      !['todo', 'review', 'mastered'].includes(String(e.status)) ||
      typeof e.updatedAt !== 'string' ||
      !Number.isFinite(Date.parse(e.updatedAt))
    )
      throw new Error('备份中的学习状态无效。');
    if (e.status !== 'todo' && !validDate(e.completedOn))
      throw new Error('备份中的完成日期无效。');
    entries[id] = {
      status: e.status as Status,
      updatedAt: e.updatedAt,
      ...(e.status !== 'todo' ? { completedOn: e.completedOn as string } : {}),
    };
  }
  return { version: 1, startDate: d.startDate, entries };
}
export function updateStatus(
  state: StudyState,
  id: number,
  status: Status,
  now = new Date(),
): StudyState {
  if (!problems.some((p) => p.id === id) || !Object.hasOwn(labels, status))
    throw new Error('题目或状态无效。');
  const old = state.entries[id];
  return {
    ...state,
    entries: {
      ...state.entries,
      [id]: {
        status,
        updatedAt: now.toISOString(),
        ...(status === 'todo'
          ? {}
          : { completedOn: old?.completedOn ?? dateKey(now) }),
      },
    },
  };
}
