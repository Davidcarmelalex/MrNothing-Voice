import * as SplashScreen from 'expo-splash-screen';
import { AccessibilityInfo } from 'react-native';

import { createSplashHandoff } from './splash';

let reduceMotion = false;
void AccessibilityInfo.isReduceMotionEnabled()
  .then((value) => {
    reduceMotion = value;
  })
  .catch(() => undefined);

/** The app's one splash handoff: the first screen to lay out calls `ready`. */
export const appSplash = createSplashHandoff({
  hide: () => SplashScreen.hide(),
  setOptions: (options) => SplashScreen.setOptions(options),
  reducedMotion: () => reduceMotion,
});
