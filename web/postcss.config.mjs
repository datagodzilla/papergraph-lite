// SPEC-025: Tailwind v4 through PostCSS, which Next.js runs under both webpack and Turbopack.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
