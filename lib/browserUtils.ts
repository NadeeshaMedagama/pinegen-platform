
export function isIOSSafari(): boolean {
  if (typeof navigator === "undefined") return false;

  const userAgent = navigator.userAgent;

  const isIOS =
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1);

  const isSafari =
    /Safari/i.test(userAgent) &&
    !/Chrome|CriOS|FxiOS|EdgiOS|OPiOS/i.test(userAgent);

  return isIOS && isSafari;
}