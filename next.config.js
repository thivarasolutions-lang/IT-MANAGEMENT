/** @type {import('next').NextConfig} */
module.exports = {
  experimental: {
    // Pages you already visited open instantly for 30s instead of re-fetching.
    staleTimes: { dynamic: 30, static: 180 },
  },
};
