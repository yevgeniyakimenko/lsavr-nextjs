/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['typeorm', 'mongodb'],
  allowedDevOrigins: ['192.168.1.*'],
}

module.exports = nextConfig
