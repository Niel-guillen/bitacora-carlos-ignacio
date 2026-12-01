// Estilos de Sproutly: se compilan a app.css con scripts/build-css.sh
module.exports = Object.assign({
darkMode: 'class',
theme: {
extend: {
fontFamily: {
display: ['Outfit', 'sans-serif'],
sans: ['DM Sans', 'sans-serif'],
},
colors: {
sprout: {
50: '#FAF9F5',
100: '#E9F6EE',
200: '#B7E4C7',
300: '#95D5B2',
400: '#74C69D',
500: '#40916C',
600: '#2D6A4F',
700: '#245A43',
800: '#1B4332',
900: '#133527',
950: '#0B1F17',
},
peach: {
100: '#FDEBDC',
200: '#FAD3B3',
400: '#F4A261',
500: '#E78A44',
},
mint: {
100: '#F9FEFB',
200: '#E8FBF2',
300: '#CCF6E2',
400: '#A6F0CF',
500: '#6EE7B7',
600: '#55B58F',
700: '#387D62',
800: '#1C4535',
900: '#061911',
}
}
}
}
}, { content: ['./index.html'] });
