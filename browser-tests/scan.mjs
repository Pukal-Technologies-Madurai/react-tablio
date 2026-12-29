import AxeBuilder from '@axe-core/playwright';

/**
 * Accessibility scan of `selectors`. Rows and panels fade in when they appear, and contrast only
 * counts once they are fully shown, so running animations finish first.
 */
export async function scanPage(page, ...selectors) {
  await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.allSettled(document.getAnimations().map(animation => animation.finished));
  });
  return selectors.reduce((builder, selector) => builder.include(selector), new AxeBuilder({page})).analyze();
}
