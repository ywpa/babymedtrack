/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        mist: "#f7f4ec",
        sage: "#dceadf",
        pine: "#36554f",
        butter: "#f7e8a4",
        coral: "#f8c4bd",
        ink: "#213034",
        cloud: "#fffdf8"
      },
      fontFamily: {
        sans: ['"Nunito Sans"', "system-ui", "sans-serif"],
        display: ['"DM Serif Display"', "Georgia", "serif"]
      },
      boxShadow: {
        card: "0 14px 35px rgba(33, 48, 52, 0.08)"
      }
    }
  },
  plugins: []
};
