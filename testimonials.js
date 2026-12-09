(() => {
  const rows = [...document.querySelectorAll('.testi-row')];
  if (!rows.length) return;

  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function card(review) {
    const article = element('article', 'testi-card');
    const person = element('div', 'testi-person');
    const avatar = element('span', 'testi-avatar', Array.from(review.name.trim())[0]);
    avatar.setAttribute('aria-hidden', 'true');
    const identity = element('div', '');
    identity.append(element('div', 'testi-name', review.name));
    if (review.date) identity.append(element('div', 'testi-date', review.date));
    person.append(avatar, identity);
    const stars = element('div', 'stars', '★'.repeat(review.stars));
    stars.setAttribute('aria-label', `${review.stars} de 5 estrellas`);
    article.append(person, stars, element('p', 'testi-text', review.text));
    return article;
  }

  function copy(node) {
    const clone = node.cloneNode(true);
    clone.dataset.testiCopy = '';
    clone.setAttribute('aria-hidden', 'true');
    clone.inert = true;
    return clone;
  }

  // Each track has two identical halves, each at least as wide as its viewport.
  function fill(row) {
    const track = row.querySelector('.testi-track');
    track.querySelectorAll('[data-testi-copy]').forEach(node => node.remove());
    const group = track.firstElementChild;
    const originals = [...group.children];
    const width = group.getBoundingClientRect().width;
    if (!width) return;
    const repeats = Math.max(1, Math.ceil(row.clientWidth / width));
    for (let i = 1; i < repeats; i++) {
      originals.forEach(node => group.append(copy(node)));
    }
    track.append(copy(group));
    row.style.setProperty('--testi-duration', `${group.getBoundingClientRect().width / 36}s`);
    row.classList.add('is-ready');
  }

  fetch('/reviews.json')
    .then(response => {
      if (!response.ok) throw new Error('Reviews unavailable');
      return response.json();
    })
    .then(reviews => {
      if (!Array.isArray(reviews) || reviews.length < 2 || !reviews.every(review =>
        review && typeof review.name === 'string' && review.name.trim() &&
        typeof review.text === 'string' && review.text.trim() &&
        (review.date === undefined || typeof review.date === 'string') &&
        Number.isInteger(review.stars) && review.stars >= 1 && review.stars <= 5
      )) throw new Error('Invalid reviews');
      const middle = Math.ceil(reviews.length / 2);
      rows.forEach((row, index) => {
        const group = row.querySelector('.testi-group');
        const items = index === 0 ? reviews.slice(0, middle) : reviews.slice(middle);
        group.replaceChildren(...items.map(card));
      });
    })
    // Keep the original six HTML reviews on network or data errors.
    .catch(() => {})
    .finally(() => {
      rows.forEach(fill);
      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(entries => entries.forEach(entry => fill(entry.target)));
        rows.forEach(row => observer.observe(row));
      } else {
        window.addEventListener('resize', () => rows.forEach(fill));
      }
    });
})();
