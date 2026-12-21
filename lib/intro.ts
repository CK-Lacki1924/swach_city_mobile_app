import * as SecureStore from 'expo-secure-store';

// E-01: whether the animated intro plays when the app opens (on unless turned off in Profile)
const SHOW_INTRO_KEY = 'show_intro';

export async function getShowIntro(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(SHOW_INTRO_KEY)) !== 'false';
  } catch {
    return true;
  }
}

export async function setShowIntro(show: boolean) {
  await SecureStore.setItemAsync(SHOW_INTRO_KEY, show ? 'true' : 'false').catch(() => {});
}

// Screens behind the intro (Home) wait for it to finish before starting their own animations
let introFinished = false;
const waiting = new Set<() => void>();

export function markIntroFinished() {
  if (introFinished) return;
  introFinished = true;
  waiting.forEach((run) => run());
  waiting.clear();
}

/** Runs `run` once the intro is over (at once if it already is); returns a cancel function */
export function whenIntroFinished(run: () => void): () => void {
  if (introFinished) {
    run();
    return () => {};
  }
  waiting.add(run);
  return () => waiting.delete(run);
}
