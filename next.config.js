/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    cpus: 1,
    serverActions: { allowedOrigins: ["*"] }
  }
};

module.exports = nextConfig;
