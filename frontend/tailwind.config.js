/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#101014',
          card: '#1C1C24',
          elevated: '#24242F',
          primary: '#FF4D79',
          primaryHover: '#FF3366',
          secondary: '#A855F7',
          text: '#FFFFFF',
          muted: '#A1A1AA'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        glow: '0 10px 40px -10px rgba(255, 77, 121, 0.45)',
        purpleGlow: '0 10px 40px -10px rgba(168, 85, 247, 0.35)',
        card: '0 20px 50px rgba(0, 0, 0, 0.55)'
      }
    }
  },
  plugins: []
};
