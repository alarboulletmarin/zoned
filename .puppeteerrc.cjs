const { join } = require("node:path");

const isVercel = !!process.env.VERCEL;

/**
 * Puppeteer install config.
 *
 * - **Local dev**: download Chrome into `node_modules/.cache/puppeteer`
 *   so the binary stays inside the cache directory that build tools and
 *   Vercel both ignore by default.
 * - **Vercel**: skip the download. The production build prerenders with
 *   React and does not launch Chrome.
 */
module.exports = {
  skipDownload: isVercel,
  cacheDirectory: join(__dirname, "node_modules", ".cache", "puppeteer"),
};
