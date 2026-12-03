import { ageFromBirthDate } from './dates.js';

export function privateUser(user) {
  return {
    _id: user.id,
    username: user.username,
    email: user.email,
    name: user.name,
    lastName: user.lastName,
    birthDate: user.birthDate,
    age: ageFromBirthDate(user.birthDate),
    bio: user.bio,
    interests: user.interests,
    avatarColor: user.avatarColor,
    avatarMediaId: user.avatarMediaId?.toString() ?? null,
    photoIds: user.photoIds.map(id => id.toString()),
  };
}

export function publicUser(user) {
  return {
    _id: user._id.toString(),
    username: user.username,
    name: user.name,
    lastName: user.lastName,
    age: ageFromBirthDate(user.birthDate),
    bio: user.bio,
    interests: user.interests,
    avatarMediaId: user.avatarMediaId?.toString() ?? null,
    avatarColor: user.avatarColor,
  };
}

export function friendshipDto(friendship) {
  const userA = friendship.userA.toString();
  const userB = friendship.userB.toString();
  const requesterId = friendship.requesterId.toString();

  return {
    _id: friendship._id.toString(),
    requesterId,
    recipientId: requesterId === userA ? userB : userA,
    status: friendship.status,
    updatedAt: friendship.updatedAt,
  };
}