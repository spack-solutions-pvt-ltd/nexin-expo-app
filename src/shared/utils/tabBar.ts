import { makeMutable } from 'react-native-reanimated';

// A screen sets this while the user scrolls; the tab bar slides away while it is true.
export const tabBarHidden = makeMutable(false);
