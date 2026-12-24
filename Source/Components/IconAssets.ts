import type { CSSProperties } from 'react';

const iconFiles = import.meta.glob<string>('../Assets/Icons/*.svg', {
  eager: true,
  import: 'default',
  query: '?url',
});
const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const icons = new Map(
  Object.entries(iconFiles).map(([path, url]) => {
    const name = normalize(
      path
        .split('/')
        .pop()
        ?.replace(/\.svg$/i, '') ?? '',
    );
    const style: CSSProperties = { maskImage: 'url(' + JSON.stringify(url) + ')' };
    return [name, { url, style }];
  }),
);

export function getIconUrl(name: string) {
  return icons.get(normalize(name))?.url;
}

export function getIconMaskStyle(name: string) {
  return icons.get(normalize(name))?.style;
}
