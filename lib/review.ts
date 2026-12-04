export type ReviewRound = {
  order: number[];
  checked: number[];
  generation: number;
};
export function shuffled(
  ids: readonly number[],
  random = Math.random,
): number[] {
  const result = [...ids];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  // A refresh must visibly change an existing order when there is a choice.
  if (result.length > 1 && result.every((id, i) => id === ids[i])) {
    [result[0], result[1]] = [result[1], result[0]];
  }
  return result;
}
export function reconcileRound(
  round: ReviewRound,
  eligible: readonly number[],
): ReviewRound {
  const allowed = new Set(eligible);
  const retained = round.order.filter((id) => allowed.has(id));
  const existing = new Set(retained);
  const added = shuffled(eligible.filter((id) => !existing.has(id)));
  return {
    ...round,
    order: [...retained, ...added],
    checked: round.checked.filter((id) => allowed.has(id)),
  };
}
export function resetRound(round: ReviewRound): ReviewRound {
  return {
    order: shuffled(round.order),
    checked: [],
    generation: round.generation + 1,
  };
}
export function markRound(
  round: ReviewRound,
  id: number,
  checked: boolean,
): ReviewRound {
  if (!round.order.includes(id)) return round;
  return {
    ...round,
    checked: checked
      ? [...new Set([...round.checked, id])]
      : round.checked.filter((value) => value !== id),
  };
}
