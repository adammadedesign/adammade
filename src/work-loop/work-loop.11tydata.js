// Draft: the endless sideways All work idea. Only served by the local dev server, never built for the live site.
export default {
  eleventyExcludeFromCollections: true,
  eleventyComputed: {
    permalink: (data) => (data.eleventy && data.eleventy.env && data.eleventy.env.runMode === 'serve' ? '/work-loop/' : false),
  },
};
