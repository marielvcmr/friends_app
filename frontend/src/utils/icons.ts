import type { ImageSourcePropType } from 'react-native';

export const APP_LOGO: ImageSourcePropType = require('@/assets/logos/friends_logo.png');

export const ICONS = {
  user: require('@/assets/icons/user.png') as ImageSourcePropType,
  lock: require('@/assets/icons/lock.png') as ImageSourcePropType,
  eye: require('@/assets/icons/eye.png') as ImageSourcePropType,
  eyeOff: require('@/assets/icons/eye-off.png') as ImageSourcePropType,
  arrowLeft: require('@/assets/icons/arrow-left.png') as ImageSourcePropType,
  library: require('@/assets/icons/library.png') as ImageSourcePropType,
  camera: require('@/assets/icons/camera.png') as ImageSourcePropType,
  refresh: require('@/assets/icons/refresh.png') as ImageSourcePropType,
  search: require('@/assets/icons/search.png') as ImageSourcePropType,
  close: require('@/assets/icons/close.png') as ImageSourcePropType,
  add: require('@/assets/icons/add.png') as ImageSourcePropType,
  check: require('@/assets/icons/check.png') as ImageSourcePropType,
  compass: require('@/assets/icons/compass.png') as ImageSourcePropType,
  userPlus: require('@/assets/icons/user-plus.png') as ImageSourcePropType,
  chat: require('@/assets/icons/chat.png') as ImageSourcePropType,
  users: require('@/assets/icons/users.png') as ImageSourcePropType,
  chevronDown: require('@/assets/icons/chevron-down.png') as ImageSourcePropType,
  filter: require('@/assets/icons/filter.png') as ImageSourcePropType,
  send: require('@/assets/icons/send.png') as ImageSourcePropType,
  moreHorizontal: require('@/assets/icons/more-horizontal.png') as ImageSourcePropType,
  moreVertical: require('@/assets/icons/more-vertical.png') as ImageSourcePropType,
} as const;

export type IconName = keyof typeof ICONS;
