/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        retainly: {
          sidebar: '#343C5B',
          sidebarActive: '#1E243B',
          header: '#0D1230',
          royalBlue: '#2541B2',
          royalBlueHover: '#1D338F',
          profileBox: '#3B4468',
          bg: '#F3F5F9',
          card: '#FFFFFF',
          textDark: '#1A202C',
          textMuted: '#718096'
        }
      }
    },
  },
  plugins: [],
}
