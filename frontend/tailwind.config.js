/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#12131A",
        panel: "#1A1C25",
        border: "#2A2C38",
        muted: "#8A8D9E",
        fg: "#EDEDED",
        diffgreen: "#4CBB6C",
        diffgreendim: "#1F3D2B",
        diffred: "#E5534B",
        diffreddim: "#3D2323",
        amber: "#E8A33D",
        violet: "#9D7CD8",
      },
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
