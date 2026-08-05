import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-fraunces)", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-plex-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        // Named brand tokens, referenced directly as arbitrary values
        // (`bg-[#1F3D2E]`) throughout the components for clarity, and
        // mirrored here so they're also available as `bg-brand-pine` etc.
        brand: {
          pine: "#1F3D2E",
          rust: "#C7622A",
          stone: "#FAF7F2",
          ink: "#22201B",
          gold: "#B08D57",
        },
      },
    },
  },
  plugins: [],
};

export default config;
