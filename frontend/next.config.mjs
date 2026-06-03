/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['2c84-105-155-80-233.ngrok-free.app'],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      // Serve uploaded files (thumbnails, videos) from course-service
      { source: "/uploads/:path*", destination: "http://localhost:8082/uploads/:path*" },
      // Proxy /backend/{service}/api/* → http://localhost:{port}/api/*
      { source: "/backend/auth/:path*", destination: "http://localhost:8081/:path*" },
      { source: "/backend/course/:path*", destination: "http://localhost:8082/:path*" },
      { source: "/backend/quiz/:path*", destination: "http://localhost:8083/:path*" },
      { source: "/backend/notification/:path*", destination: "http://localhost:8084/:path*" },
      { source: "/backend/analytics/:path*", destination: "http://localhost:8085/:path*" },
      { source: "/backend/ai/:path*", destination: "http://localhost:8086/:path*" },
      { source: "/backend/platform/:path*", destination: "http://localhost:8087/:path*" },
    ]
  },
}

export default nextConfig
