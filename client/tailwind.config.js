/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF6B00',
          'orange-light': '#FFF1E6',
          amber: '#FFA116',
          green: '#57C76F',
          'green-light': '#F3FBF3',
          bg: '#FFFDF8',
          border: '#EAEAEA',
          text: '#1B1B1B',
          muted: '#6B7280',
          obsidian: '#111214',
          espresso: '#181410',
          surface: '#1A1C20',
          'surface-light': '#24272D',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'Cambria', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.04), 0 6px 20px rgba(0,0,0,0.03)',
        'card-hover': '0 10px 32px -6px rgba(27,27,27,0.10), 0 4px 12px -2px rgba(255,107,0,0.06)',
        orange: '0 8px 24px -4px rgba(255,107,0,0.32)',
        green: '0 8px 24px -4px rgba(87,199,111,0.30)',
        studio: '0 24px 60px -12px rgba(10,12,16,0.45)',
      },
      backgroundImage: {
        'dot-grid': 'radial-gradient(#D4D4D8 1px, transparent 1px)',
        'dot-grid-dark': 'radial-gradient(rgba(255,255,255,0.10) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
