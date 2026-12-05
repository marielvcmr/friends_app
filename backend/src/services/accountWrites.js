import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';

const pendingWrites = new Map();

export async function withAccountWrites(accountIds, work) {
  const ids = [...new Set(accountIds.map(id => id.toString()))];
  const previous = ids.map(id => pendingWrites.get(id)).filter(Boolean);
  const { promise, resolve } = Promise.withResolvers();

  for (const id of ids) {
    pendingWrites.set(id, promise);
  }

  try {
    await Promise.all(previous);

    const activeIds = await User.find({
      _id: { $in: ids },
      deletingAt: null,
    }).distinct('_id');
    const active = new Set(activeIds.map(id => id.toString()));

    if (!active.has(ids[0])) {
      throw new AppError(401, 'UNAUTHORIZED', 'Account is unavailable');
    }

    if (active.size !== ids.length) {
      throw new AppError(404, 'NOT_FOUND', 'A participant is unavailable');
    }

    return await work();
  } finally {
    resolve();

    for (const id of ids) {
      if (pendingWrites.get(id) === promise) {
        pendingWrites.delete(id);
      }
    }
  }
}
