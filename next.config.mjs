/** @type {import('next').NextConfig} */
// BASE_PATH задаётся при сборке для GitHub Pages («/legka»); локально пусто.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  trailingSlash: true,
};
export default nextConfig;
