/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f0ff',
          100: '#e0e0ff',
          200: '#c1c1ff',
          300: '#a3a3ff',
          400: '#8585ff',
          500: '#6259ca', // Cor principal original
          600: '#403fad', // Hover
          700: '#3636a1',
          800: '#2c2c95',
          900: '#232380',
          950: '#1a1a6b',
        },
        secondary: '#64748b',
        success: '#10b981',
        warning: '#f59e0b',
        danger: '#ef4444',
        info: '#06b6d4',
      },
      fontFamily: {
        'roboto': ['Roboto', 'sans-serif'],
        'montserrat': ['Montserrat', 'sans-serif'],
        'raleway': ['Raleway', 'sans-serif'],
        'archivo': ['Archivo', 'sans-serif'],
      },
      boxShadow: {
        'custom': '0 10px 30px 0 rgba(24, 28, 33, 0.05)',
        'custom-lg': '0 20px 40px 0 rgba(24, 28, 33, 0.1)',
      },
      backgroundColor: {
        'galaxy-gradient': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      },
    },
  },
  plugins: [],
}
