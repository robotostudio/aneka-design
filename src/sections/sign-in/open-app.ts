type Router = { push: (href: string) => void; prefetch: (href: string) => void };

const OPEN_MS = 450;

/** Load the app while the password is being typed, so it's ready to open. */
export function warm(router: Router, href: string) {
  router.prefetch(href);
  // Prefetching does nothing in development, so this gets the page built in time.
  if (process.env.NODE_ENV === "development") fetch(href).catch(() => {});
}

function arrived(href: string) {
  return new Promise<void>((resolve) => {
    const giveUp = performance.now() + 1500;
    const look = () => {
      if (location.pathname === href || performance.now() > giveUp) return resolve();
      setTimeout(look, 16);
    };
    look();
  });
}

/**
 * The panel's card opens out until it is the app. The browser holds the old
 * page while the new one gets ready, then the new page grows from the card.
 * Without a card to grow from, or with reduced motion, it just goes there.
 */
export function openApp(router: Router, href: string) {
  const card = document.querySelector("[data-story-card]")?.getBoundingClientRect();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!card?.width || calm || !document.startViewTransition) return router.push(href);

  const { innerWidth: width, innerHeight: height } = window;
  const from = `inset(${card.top}px ${width - card.right}px ${height - card.bottom}px ${card.left}px round 12px)`;
  const root = document.documentElement;

  const transition = document.startViewTransition(async () => {
    router.push(href);
    await arrived(href);
  });
  transition.ready
    .then(() => {
      const both = { duration: OPEN_MS, fill: "both" as const };
      root.animate(
        { opacity: [1, 1], mixBlendMode: ["normal", "normal"] },
        { ...both, pseudoElement: "::view-transition-old(root)" },
      );
      root.animate(
        { clipPath: [from, "inset(0 round 0)"], mixBlendMode: ["normal", "normal"] },
        { ...both, easing: "cubic-bezier(0.2, 0, 0, 1)", pseudoElement: "::view-transition-new(root)" },
      );
      root.animate(
        { opacity: [0, 1] },
        { ...both, duration: 140, easing: "ease-out", pseudoElement: "::view-transition-new(root)" },
      );
    })
    // The browser skips it if the tab is hidden. The page still changes.
    .catch(() => {});
}
