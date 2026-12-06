/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#f5f0e6',
        cream: '#fbf8f1',
        ink: '#171b24',
        'ink-soft': '#2a3040',
        muted: '#736d61',
        line: '#e4dbc9',
        coral: '#ec6a4b',
        'coral-soft': '#fbe4dc',
        teal: '#1f7a6c',
        'teal-soft': '#dcefe9',
        gold: '#c9932f',
        'gold-soft': '#f7ecd2',
        plum: '#7757b8',
        'plum-soft': '#ece5fa',
      },
      fontFamily: {
        display: ['"Iowan Old Style"', 'Georgia', 'Cambria', 'serif'],
        sans: ['Inter', '"Segoe UI"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 50px -28px rgba(23, 27, 36, 0.35)',
        card: '0 1px 0 rgba(255,255,255,0.8) inset, 0 12px 30px -24px rgba(23,27,36,0.35)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        floaty: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        confetti: {
          '0%': { opacity: '0', transform: 'translateY(-10px) rotate(0deg)' },
          '20%': { opacity: '1' },
          '100%': { opacity: '0', transform: 'translateY(120px) rotate(320deg)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.45s ease-out',
        'pop-in': 'popIn 0.25s ease-out',
        floaty: 'floaty 6s ease-in-out infinite',
        confetti: 'confetti 2.8s ease-in forwards',
      },
    },
  },
  plugins: [],
};
