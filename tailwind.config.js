export default {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter Variable', 'system-ui', 'sans-serif'],
      },
      opacity: {
        15: '0.15',
        35: '0.35',
        45: '0.45',
        55: '0.55',
        65: '0.65',
        85: '0.85',
      },
      boxShadow: {
        '2xs': '0 1px rgb(6 53 46 / 5%)',
        xs: '0 1px 2px rgb(6 53 46 / 5%)',
        card: '0 1px 2px rgb(6 53 46 / 4%), 0 4px 12px rgb(6 53 46 / 3%)',
        'card-hover': '0 4px 16px rgb(6 53 46 / 8%), 0 1px 3px rgb(6 53 46 / 5%)',
      },
      backdropBlur: { xs: '2px' },
    },
  },
};
