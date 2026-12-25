/** True while a dialog covers the window: nothing may then unmount the page below or open over it. */
export const modalOpen = () => document.querySelector('[aria-modal="true"]') !== null;
