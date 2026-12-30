/** Remembered in this browser, so every page opens with the sidebar as you left it. */
export const sidebarKey = "aneka-sidebar";

/**
 * Runs before the first paint, so a page left collapsed doesn't open wide and jump. The sidebar takes over from it.
 * It has its own file because the layout runs on the server, and can't import one that uses hooks.
 */
export const beforePaint = `try{if(localStorage.getItem("${sidebarKey}")==="collapsed")document.documentElement.dataset.sidebar="collapsed"}catch{}`;
