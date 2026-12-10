/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F8F6F1',
        cream: '#EFEAE0',
        forest: '#243D35',
        sage: '#A5B5A1',
        gold: '#C5A46D',
        charcoal: '#292B28',
        muted: '#777A73',
      },
      fontFamily: {
        display: ['Alexandria', 'sans-serif'],
        body: ['IBM Plex Sans Arabic', 'Tajawal', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 26px rgba(36, 61, 53, .055)',
      },
    },
  },
}
