/**
 * Shared Eleventy configuration for Challenge 2 (Static Site Generation).
 *
 * Provides:
 *  - Passthrough copy for CSS and images.
 *  - A "dateFormat" filter for human-readable dates.
 *  - A "rel" filter to strip leading slashes (useful for relative paths on
 *    Arweave gateways).
 *  - Sensible directory defaults (src -> _site).
 *
 * Extend in your own .eleventy.js:
 *
 *   const base = require("../../shared/challenge2-ssg/.eleventy.js");
 *   module.exports = function (eleventyConfig) {
 *     base(eleventyConfig);
 *     // add your own customisations here
 *     return { dir: { input: "src", output: "_site", includes: "_includes" } };
 *   };
 */

module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/images");

  eleventyConfig.addFilter("dateFormat", function (date) {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  });

  eleventyConfig.addFilter("rel", function (url) {
    return (url || "").replace(/^\//, "");
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      output: "_site",
    },
  };
};
