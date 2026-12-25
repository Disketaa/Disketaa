/** Translate Vite's SSR-only source URLs to files emitted by this exact client build. */
export function resolvePrerenderAssets(html, manifest) {
  return html.replace(
    /(\b(?:src|href)=")\/(Source\/Assets\/[^"]+)(")/g,
    (_match, prefix, source, suffix) => {
      const file = manifest[source]?.file;
      if (typeof file !== 'string' || !file.startsWith('assets/')) {
        throw new Error('Missing built asset for prerender: ' + source);
      }
      return prefix + './' + file + suffix;
    },
  );
}
