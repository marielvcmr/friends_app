export function pairKey(firstId, secondId) {
  const ids = [firstId.toString(), secondId.toString()];
  const [userA, userB] = ids.sort();

  return { userA, userB };
}