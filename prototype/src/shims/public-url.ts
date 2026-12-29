/**
 * Until LIBO has its own web address, a demo poster opens the page where people can download the
 * demo app. The part after # tells LIBO's own scanner which café the poster belongs to.
 */
const DOWNLOAD_PAGE = "https://github.com/shizumahozuki-cyber/libo/releases/tag/android-latest";
export const publicUrl = (path: string) => `${DOWNLOAD_PAGE}#${path}`;
