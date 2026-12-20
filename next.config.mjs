/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['172.30.1.73', 'localhost', '127.0.0.1'],
  output: 'standalone',
  outputFileTracingIncludes: {
    '/**': [
      './node_modules/mysql2/**/*',
      './node_modules/nodemailer/**/*',
      './node_modules/@tosspayments/**/*',
      './node_modules/blowfish/**/*',
      './node_modules/javascript-blowfish/**/*',
      './node_modules/zod/**/*',
      './node_modules/react-hook-form/**/*',
      './node_modules/@hookform/**/*',
      './node_modules/lucide-react/**/*'
    ],
  },
  async rewrites() {
    return [
      {
        source: '/%EA%B0%B1%EB%85%84%EA%B8%B0%ED%95%99%EA%B5%90',
        destination: '/bandwalk',
      },
      {
        source: '/갱년기학교',
        destination: '/bandwalk',
      },
    ];
  },
};

export default nextConfig;
