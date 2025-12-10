/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./views/**/*.ejs"], // Ye line important hai, saare EJS files track honge
  theme: {
    extend: {
      colors: {
        primary: '#2563eb', 
        secondary: '#1e293b',
      }
    },
  },
  plugins: [],
}