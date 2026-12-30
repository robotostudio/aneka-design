/**
 * Pictures dropped into a post used to stay in Write. Now they join the Media library,
 * so this only finds the older ones, for posts that still have them.
 */
export const savedImage = (id: string | null) => (id ? localStorage.getItem(`aneka-write-image-${id}`) : null);
