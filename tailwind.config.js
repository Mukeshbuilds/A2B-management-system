/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        a2b: {
          red: '#A91D2B',
          deepRed: '#781724',
          ivory: '#F7F4ED',
          charcoal: '#202329',
          gold: '#C49A53',
          softGrey: '#E9E7E1',
          green: '#25865A',
          orange: '#D98A35',
          navy: '#182235',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', '"Plus Jakarta Sans"', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
