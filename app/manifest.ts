import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Duit Cash Book',
    short_name: 'Duit',
    start_url: '/',
    display: 'standalone',
    background_color: '#F2F2F2',
    theme_color: '#2E4169',
  }
}
