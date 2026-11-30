import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Лёгка',
    short_name: 'Лёгка',
    start_url: '/plan',
    display: 'standalone',
    background_color: '#F0F4F8',
    theme_color: '#2B8CBE',
    lang: 'ru',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
}
