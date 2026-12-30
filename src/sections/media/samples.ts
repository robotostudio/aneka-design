import type { Incoming, MediaItem } from "./store";

/** Photos from Lorem Picsum. Their file names and descriptions are ours. */
const photo = (id: number, width: number, height: number) => {
  const at = (w: number) => `https://picsum.photos/id/${id}/${w}/${Math.round((w * height) / width)}`;
  return { src: at(1600), thumb: at(640), width, height };
};

/** The Roboto wordmark, from robotostudio.com. */
const wordmark =
  "M102.556 3.6H113.028H119.889V0H102.556V3.6Z M109.417 18H113.028V3.6L109.417 7.2V18Z M16.25 12.24L19.1389 9.36V3.6L15.5278 0H7.22222L3.61111 3.6H15.5278V9.36H7.18972L5.05555 11.4876H3.61111V3.6L0 7.2V18H3.61111V12.2076H10.0822L15.5278 18H19.8611L14.8056 12.24H16.25Z M28.8889 18H38.2778L41.8889 14.4H28.8889V18Z M41.8889 0H32.5L28.8889 3.6H41.8889V0Z M25.2778 7.2V14.4L28.8889 14.4V3.6L25.2778 7.2Z M41.8889 14.4L45.5 10.8V3.6H41.8889V14.4Z M94.6111 0H85.2222L81.6111 3.6H94.6111V0Z M78 7.2V14.4H81.6111V3.6L78 7.2Z M81.6111 18H91L94.6111 14.4L81.6111 14.4V18Z M94.6111 14.4L98.2222 10.8V3.6H94.6111V14.4Z M122.778 7.2V14.4H126.389V3.6L122.778 7.2Z M126.389 18H135.778L139.389 14.4L126.389 14.4V18Z M139.389 3.6L139.389 14.4L143 10.8V3.6H139.389Z M139.389 0H130L126.389 3.6H139.389L139.389 0Z M58.5 0L54.8889 3.6H68.6111V7.56H57.9222L56.1889 9.72H54.8889V3.6L51.2778 7.2V14.4H54.8889V10.44H68.6111V14.4H54.8889V18H68.6111L72.2222 14.4V10.8H69.3333V9.72L72.2222 6.84V3.6L68.6111 0H58.5Z";

const logo = (ink: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 160"><path fill="${ink}" transform="translate(68.5 58.4) scale(2.4)" d="${wordmark}"/></svg>`,
  )}`;

const day = 24 * 60;
const MB = 1024 * 1024;

type Sample = Partial<MediaItem> & Pick<MediaItem, "name" | "title" | "src" | "thumb" | "width" | "height"> & { ago: number };

const list: Sample[] = [
  { name: "IMG_4821.jpg", title: "IMG_4821", ...photo(513, 4373, 3280), size: 6.1 * MB, by: "You", ago: 38, suggestion: "Two men seen from behind at a long wooden table in a bright café" },
  { name: "team-offsite-2026.jpg", title: "Team offsite", ...photo(164, 1200, 800), size: 0.9 * MB, by: "Jonas Weber", ago: 180, suggestion: "Yellow and white houses along a canal, with small boats moored alongside", caption: "Two days in Bruges, one long lunch" },
  { name: "desk-research.jpg", title: "Desk research", ...photo(20, 3670, 2462), size: 3.8 * MB, by: "You", ago: 300, alt: "An open magazine, pencils, a phone and a keyboard spread across a desk" },
  { name: "customer-northwind-crowd.jpg", title: "Northwind launch night", ...photo(452, 4096, 2722), size: 4.4 * MB, by: "Priya Nair", ago: day, alt: "A concert crowd with raised hands, lit blue and green from the stage", caption: "Northwind's launch party sold out in a day" },
  { name: "studio-desk.jpg", title: "Studio desk", ...photo(534, 4000, 3000), size: 5.2 * MB, by: "Priya Nair", ago: 1.2 * day, suggestion: "A wooden desk with a leather folder, beside an orange chair" },
  { name: "flower-opening.mp4", title: "Flower opening", kind: "video", src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", thumb: "", width: 960, height: 540, duration: 5, size: 1.1 * MB, by: "You", ago: 2 * day, alt: "A red flower opening in fast motion" },
  { name: "roboto-logo-light.png", title: "Roboto logo, light", src: logo("#f5f4f2"), thumb: logo("#f5f4f2"), width: 1440, height: 480, size: 0.04 * MB, by: "Jonas Weber", ago: 3 * day, alt: "Roboto" },
  { name: "laptop-and-notes.jpg", title: "Laptop and notes", ...photo(180, 2400, 1600), size: 1.7 * MB, by: "You", ago: 4 * day, alt: "A laptop beside an open notebook with a pen on it" },
  { name: "office-new-york.jpg", title: "New York office", ...photo(299, 5000, 3288), size: 7.9 * MB, by: "Jonas Weber", ago: 5 * day, alt: "A New York street lined with old brick buildings, with a glass tower at the far end" },
  { name: "delivery-van.jpg", title: "Delivery van", ...photo(514, 3179, 4238), size: 5.6 * MB, by: "Priya Nair", ago: 6 * day, alt: "A white four-by-four parked outside a wooden house" },
  { name: "red-coffee.jpg", title: "Coffee on red", ...photo(63, 5000, 2813), size: 2.2 * MB, by: "You", ago: 8 * day, alt: "A white mug of coffee on a bright red table, seen from above" },
  { name: "customer-summit-san-francisco.jpg", title: "Customer summit, San Francisco", ...photo(392, 5000, 3333), size: 6.7 * MB, by: "Jonas Weber", ago: 11 * day, alt: "The Golden Gate Bridge under a pink evening sky", caption: "See you in San Francisco this April" },
  { name: "IMG_3977.jpg", title: "IMG_3977", ...photo(42, 3456, 2304), size: 3.1 * MB, by: "Priya Nair", ago: 14 * day, suggestion: "A long wooden café table with a coffee cup and a phone on it" },
  { name: "road-ahead.jpg", title: "The road ahead", ...photo(519, 4761, 3174), size: 5.9 * MB, by: "You", ago: 16 * day, alt: "An empty road running between green mountains" },
  { name: "times-square.jpg", title: "Times Square", ...photo(274, 3824, 2520), size: 4.9 * MB, by: "Jonas Weber", ago: 19 * day, alt: "Billboards lit up in Times Square at night" },
  { name: "home-office.jpg", title: "Home office", ...photo(445, 4256, 2819), size: 3.3 * MB, by: "You", ago: 23 * day, alt: "A tidy white desk by a window, with a laptop on it" },
  { name: "lake-morning.jpg", title: "Lake, early morning", ...photo(473, 5000, 3333), size: 4.1 * MB, by: "Priya Nair", ago: 27 * day, decorative: true },
  { name: "istanbul-tram.jpg", title: "Istanbul tram", ...photo(670, 2048, 1367), size: 1.6 * MB, by: "Jonas Weber", ago: 33 * day, alt: "A red tram coming down a busy shopping street in Istanbul" },
  { name: "expenses-coffee.jpg", title: "Coffee and receipts", ...photo(431, 5000, 3334), size: 4.6 * MB, by: "You", ago: 41 * day, alt: "A latte beside a pile of paper receipts on a wooden counter" },
  { name: "typewriter.jpg", title: "Typewriter keys", ...photo(403, 3997, 2665), size: 3.7 * MB, by: "Priya Nair", ago: 52 * day, alt: "The round keys of an old typewriter, close up" },
  { name: "station-rush-hour.jpg", title: "Rush hour", ...photo(348, 3872, 2592), size: 5.0 * MB, by: "Jonas Weber", ago: 60 * day, alt: "Commuters blurred by movement in a crowded station" },
  { name: "gear-flat-lay.jpg", title: "Work kit, from above", ...photo(60, 1920, 1200), size: 1.2 * MB, by: "You", ago: 75 * day, alt: "A monitor, tablet, keyboard and mouse laid out on a dark desk" },
];

export const sampleLibrary = (): MediaItem[] =>
  list.map(({ ago, ...item }) => ({
    kind: "image",
    alt: "",
    decorative: false,
    caption: "",
    size: MB,
    by: "You",
    ...item,
    id: `sample-${item.name}`,
    at: Date.now() - ago * 60_000,
  }));

/** Eight files that show everything an upload can do: four land, one drops, three are refused. */
export const sampleUploads = (): Incoming[] => [
  { name: "harbour-at-noon.jpg", type: "image/jpeg", size: 2.4 * MB, ...photo(211, 1920, 1280), suggestion: "Wooden sailing boats moored side by side in a harbour", drops: true },
  { name: "cafe-terrace.jpg", type: "image/jpeg", size: 2.1 * MB, ...photo(163, 2000, 1333), suggestion: "A wooden table outside a green café, with menus chalked on a board" },
  { name: "brand-film-final.mp4", type: "video/mp4", size: 140 * MB, duration: 95 },
  { name: "IMG_5210.jpg", type: "image/jpeg", size: 5.8 * MB, ...photo(604, 2511, 1671), suggestion: "Someone in jeans and ankle boots sitting on a high stool" },
  { name: "webinar-december.mp4", type: "video/mp4", size: 88 * MB, duration: 62 * 60 },
  { name: "old-camera.jpg", type: "image/jpeg", size: 4.7 * MB, ...photo(250, 4928, 3264), suggestion: "An old film camera resting on piano keys" },
  { name: "roboto-logo.svg", type: "image/svg+xml", size: 0.01 * MB },
  { name: "skate-park.jpg", type: "image/jpeg", size: 6.2 * MB, ...photo(281, 4928, 3264), suggestion: "A skater mid-jump at a concrete skate park lined with palm trees" },
];
