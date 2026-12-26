// Adverts. In the Android app these are real AdMob ads. In a browser preview there are none.
//
//  >>> BEFORE YOU RELEASE: put your own AdMob ad unit IDs here and set testing to false. <<<
//  Your AdMob app ID goes in android/app/src/main/res/values/strings.xml (admob_app_id).
export const AD_CONFIG = {
  testing: true,
  rewarded: 'ca-app-pub-3940256099942544/5224354917',      // Google's public test unit
  interstitial: 'ca-app-pub-3940256099942544/1033173712',  // Google's public test unit
  minSecondsBetween: 180,   // full-screen ads are never closer together than this
  firstRunsWithoutAds: 2    // new players finish this many runs before the first full-screen ad
};

export const ads = { native: !!window.androidBridge, ready: false, rewardReady: false, privacy: false, onchange: null };
let M = null, lastFull = performance.now(), fullReady = false, waiting = null, earned = false, fullDone = null;

export async function initAds() {
  if (!ads.native) return;
  try {
    const n = await import('../vendor/native.min.js'); M = n.AdMob; const R = n.RewardAdPluginEvents, I = n.InterstitialAdPluginEvents;
    // Ask for consent first where the law requires it (Google's own form)
    let info = await M.requestConsentInfo().catch(() => null);
    if (info?.isConsentFormAvailable && info.status === n.AdmobConsentStatus.REQUIRED) info = await M.showConsentForm().catch(() => info);
    ads.privacy = info?.privacyOptionsRequirementStatus === 'REQUIRED'; if (!info || !info.canRequestAds) return;
    await M.initialize({ initializeForTesting: AD_CONFIG.testing, maxAdContentRating: n.MaxAdContentRating.Teen });
    const finish = ok => { const w = waiting; waiting = null; w?.(ok); ads.rewardReady = false; setTimeout(loadReward, 400); };
    await M.addListener(R.Loaded, () => { ads.rewardReady = true; ads.onchange?.(); }); await M.addListener(R.FailedToLoad, () => { ads.rewardReady = false; setTimeout(loadReward, 45000); });
    await M.addListener(R.Rewarded, () => { earned = true; }); await M.addListener(R.Dismissed, () => finish(earned)); await M.addListener(R.FailedToShow, () => finish(false));
    const closed = () => { const f = fullDone; fullDone = null; fullReady = false; lastFull = performance.now(); f?.(); setTimeout(loadFull, 1500); };
    await M.addListener(I.Loaded, () => { fullReady = true; }); await M.addListener(I.FailedToLoad, () => { fullReady = false; setTimeout(loadFull, 60000); }); await M.addListener(I.Dismissed, closed); await M.addListener(I.FailedToShow, closed);
    ads.ready = true; loadReward(); loadFull();
  } catch (e) { console.warn('Ads are off:', e?.message || e); }
}
const loadReward = () => M?.prepareRewardVideoAd({ adId: AD_CONFIG.rewarded, isTesting: AD_CONFIG.testing, immersiveMode: true }).catch(() => { });
const loadFull = () => M?.prepareInterstitial({ adId: AD_CONFIG.interstitial, isTesting: AD_CONFIG.testing, immersiveMode: true }).catch(() => { });

// Player chose to watch an ad for a reward. Resolves true only if they earned it.
export function rewarded() {
  if (!ads.native) return Promise.resolve(true);           // browser preview: just give the reward
  if (!ads.rewardReady || waiting) return Promise.resolve(false);
  return new Promise(res => { earned = false; waiting = res; M.showRewardVideoAd().catch(() => setTimeout(() => { if (waiting === res) { waiting = null; ads.rewardReady = false; res(false); setTimeout(loadReward, 400); } }, 600)); });
}
export const canReward = () => !ads.native || ads.rewardReady;
// Between runs only, never during play
export function between(runs) {
  if (!ads.ready || !fullReady || runs <= AD_CONFIG.firstRunsWithoutAds || performance.now() - lastFull < AD_CONFIG.minSecondsBetween * 1000) return Promise.resolve();
  return new Promise(res => { fullDone = res; M.showInterstitial().catch(() => { fullDone = null; res(); }); });
}
export const privacyForm = () => M?.showPrivacyOptionsForm().catch(() => { });
