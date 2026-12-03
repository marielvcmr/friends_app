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