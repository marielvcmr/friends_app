export interface InterestOption {
  id: string;
  label: string;
}

export const INTERESTS_CATALOG: InterestOption[] = [
  { id: 'music', label: 'Music' },
  { id: 'movies', label: 'Movies' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'sports', label: 'Sports' },
  { id: 'fitness', label: 'Fitness' },
  { id: 'travel', label: 'Travel' },
  { id: 'food', label: 'Food' },
  { id: 'cooking', label: 'Cooking' },
  { id: 'reading', label: 'Reading' },
  { id: 'art', label: 'Art' },
  { id: 'photography', label: 'Photography' },
  { id: 'tech', label: 'Tech' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'nature', label: 'Nature' },
  { id: 'pets', label: 'Pets' },
  { id: 'dancing', label: 'Dancing' },
  { id: 'languages', label: 'Languages' },
  { id: 'volunteering', label: 'Volunteering' },
  { id: 'anime', label: 'Anime' },
];

export const MIN_INTERESTS = 2;
export const MAX_INTERESTS = 10;
export const MAX_BIO_LENGTH = 300;
