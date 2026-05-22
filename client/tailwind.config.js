/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#171b24",
        panel: "#f5f7fb",
        signal: "#3157d5",
        coral: "#c25b32",
        jade: "#14685a",
        copper: "#a85a26"
      },
      boxShadow: {
        glass: "0 20px 70px rgba(23,27,36,.12)",
        lift: "0 12px 36px rgba(49,87,213,.14)"
      }
    }
  },
  plugins: []
};
