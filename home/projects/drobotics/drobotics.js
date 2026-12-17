import '../../../assets/js/case-reel.js';

const film = document.querySelector('.hero__film');
const cover = document.querySelector('.hero__cover');
film.addEventListener('playing', () => { cover.hidden = true; }, { once: true });
