// Android Back, after overlays and gym mode (T-34): go back when there is
// somewhere to go back to; on any other screen with no history (a cold
// start from a reminder lands straight on Meals or Workout), go Home first;
// only Back on Home closes the app. Pure, tested in backStep.test.js.

/** 'back' | 'home' | 'exit'. */
export function backStep({ path, canGoBack, historyLength }) {
  const home = !path || path === '/';
  if (!home && canGoBack && historyLength > 1) return 'back';
  return home ? 'exit' : 'home';
}
