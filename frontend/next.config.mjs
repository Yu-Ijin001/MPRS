/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const gatewayUrl = process.env.NEXT_PUBLIC_API_GATEWAY_URL || 'http://localhost:8080';
    return [
      {
        source: '/api/gateway/:path*',
        destination: `${gatewayUrl}/api/:path*`
      }
    ];
  }
};

export default nextConfig;

