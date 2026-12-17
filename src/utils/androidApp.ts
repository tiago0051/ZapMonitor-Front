export const GOOGLE_PLAY_URL = "https://play.google.com/store/apps/details?id=br.com.zscale.app";

// No iPhone e no iPad o app do Google Play não instala (o iPad se apresenta como Mac com tela de toque)
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const canOfferAndroidApp = () => !isIos();
