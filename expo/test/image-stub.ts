import { plugin } from "bun";

// Tests import shop modules that require() image assets; swap binaries for a numeric handle like Metro gives.
plugin({
  name: "image-stub",
  setup(build) {
    build.onLoad({ filter: /\.(jpg|jpeg|png|webp|gif|mp4|ttf|otf)$/ }, () => ({
      contents: "module.exports = 0;",
      loader: "js",
    }));
  },
});
