/** Paleta oficial da marca (ver também src/config.ts). */
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        nude: '#F7EBE7',
        terracota: '#B9703D',
        argila: '#CA936F',
        areia: '#CFAA90',
        rosa: '#E5C8B8',
        coral: '#CF8F72',
        cacau: '#3B2417',
      },
      fontFamily: {
        sans: ['Quicksand', 'Nunito', 'system-ui', 'sans-serif'],
        script: ['"Ms Madi"', '"Lie to Me"', 'cursive'],
      },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
};
