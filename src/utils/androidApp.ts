export const GOOGLE_PLAY_URL = "https://play.google.com/store/apps/details?id=br.com.zscale.app";

// No iPhone e no iPad o app do Google Play não instala (o iPad se apresenta como Mac com tela de toque)
export const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const isAndroid = () => /android/i.test(navigator.userAgent);
// Aberto pelo ícone da tela de início (PWA instalado), não pelo navegador
export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
export const canOfferAndroidApp = () => !isIos();
