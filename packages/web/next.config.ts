/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@bluetrace/shared'],
  env: {
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
  },
};

export default nextConfig;
