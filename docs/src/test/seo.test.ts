import { describe, expect, it } from 'vitest';
import { applyMeta, canonicalUrl, cleanPath, pageMeta, sitePaths, siteUrl } from '../seo';
import { examples } from '../examples/registry';
import packageMetadata from '../../../package.json';

describe('search engine data', () => {
  it('gives every page its own title and a description', () => {
    const pages = sitePaths.map(path => pageMeta(path)!);
    expect(new Set(pages.map(page => page.title)).size).toBe(sitePaths.length);
    for (const page of pages) expect(page.description.length).toBeGreaterThan(40);
    for (const example of examples) expect(sitePaths).toContain(`/examples/${example.id}`);
  });
  it('names the package the way people search for it', () => {
    expect(pageMeta('/')!.title).toContain('React Tablio');
    expect(pageMeta('/')!.title).toContain('@tablio/react');
    expect(siteUrl).toBe(packageMetadata.homepage);
  });
  it('updates the head when the page changes, and lists no unknown page', () => {
    applyMeta('/api');
    expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', canonicalUrl('/api'));
    applyMeta('/nope');
    expect(document.querySelector('link[rel=canonical]')).toBeNull();
    expect(cleanPath('/api/')).toBe('/api');
    expect(cleanPath('/')).toBe('/');
  });
});
