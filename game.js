/* Карточки в стиле Anki: лицевая сторона — название, оборот — формула. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const DATE = '4 декабря';
  const LECTURE_FROM = 26;

  function sectionNumber(section) {
    const hit = String(section).match(/^(\d+)\./);
    return hit ? Number(hit[1]) : 0;
  }

  function isLecture(section) {
    return sectionNumber(section) >= LECTURE_FROM;
  }
  let deck = [];
  let index = 0;
  let flipped = false;

  const shuffle = list => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  function math(target, tex) {
    target.replaceChildren();
    try {
      katex.render(tex || '', target, {
        throwOnError: false,
        displayMode: true,
        strict: 'ignore'
      });
    } catch (error) {
      target.textContent = tex || '';
    }
  }

  function show(id) {
    document.querySelectorAll('.screen').forEach(el => el.classList.toggle('active', el.id === id));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderNotation(node, source) {
    node.replaceChildren();
    if (!source) return;
    source.split('; ').forEach((chunk, i) => {
      if (i) node.append(document.createTextNode('; '));
      const hit = chunk.match(/^(.+?) — (.*)$/);
      if (!hit) {
        node.append(document.createTextNode(chunk));
        return;
      }
      const symbol = document.createElement('span');
      try {
        katex.render(hit[1], symbol, { throwOnError: false, displayMode: false, strict: 'ignore' });
      } catch (error) {
        symbol.textContent = hit[1];
      }
      node.append(symbol, document.createTextNode(' — ' + hit[2]));
    });
  }

  function selectedSections() {
    return [...document.querySelectorAll('#cards-topic-list input:checked')].map(input => input.value);
  }

  function allFormulas() {
    return typeof FORMULAS !== 'undefined' ? FORMULAS : [];
  }

  function cardsOf(sections) {
    return allFormulas().filter(item => sections.includes(item.section));
  }

  function updateCount() {
    const count = cardsOf(selectedSections()).length;
    $('cards-available').textContent = count
      ? `Выбрано карточек: ${count}`
      : 'Выбери хотя бы одну тему';
    $('cards-play').disabled = count === 0;
  }

  function topicRow(section) {
    const count = allFormulas().filter(item => item.section === section).length;
    const label = document.createElement('label');
    label.className = 'cards-topic';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = section;
    input.checked = isLecture(section);
    input.addEventListener('change', updateCount);
    const title = document.createElement('span');
    title.className = 'cards-topic-name';
    title.textContent = section;
    const small = document.createElement('small');
    small.textContent = count + ' карт.';
    label.append(input, title, small);
    return label;
  }

  function buildTopics() {
    const list = $('cards-topic-list');
    list.replaceChildren();
    const sections = [...new Set(allFormulas().map(item => item.section))];
    let lectureShown = false;
    sections.forEach(section => {
      if (!lectureShown && isLecture(section)) {
        const heading = document.createElement('h2');
        heading.className = 'cards-date-heading';
        heading.textContent = DATE;
        list.append(heading);
        lectureShown = true;
      }
      list.append(topicRow(section));
    });
    updateCount();
  }

  function setFlipped(next) {
    flipped = next;
    const card = $('flip-card');
    card.classList.toggle('is-flipped', flipped);
    card.setAttribute('aria-pressed', flipped ? 'true' : 'false');
    card.querySelector('.flip-front').setAttribute('aria-hidden', flipped ? 'true' : 'false');
    card.querySelector('.flip-back').setAttribute('aria-hidden', flipped ? 'false' : 'true');
    $('card-hint').textContent = flipped ? 'Нажми ещё раз, чтобы вернуть название' : 'Нажми, чтобы перевернуть';
  }

  function renderCard() {
    const card = deck[index];
    if (!card) return;
    const fromDate = isLecture(card.section);
    $('cards-top-title').textContent = fromDate ? DATE : 'Карточки';
    $('cards-progress').textContent = `${index + 1} / ${deck.length}`;
    $('card-date').hidden = !fromDate;
    $('card-back-date').hidden = !fromDate;
    $('card-kicker').textContent = card.section;
    $('card-back-kicker').textContent = card.section;
    $('card-kicker').hidden = false;
    $('card-back-kicker').hidden = false;
    $('card-name').textContent = card.name;
    $('card-back-name').textContent = card.name;
    $('card-back-label').textContent = card.formula ? 'Формула' : 'Ответ';

    const formula = $('card-formula');
    const text = $('card-text');
    if (card.formula) {
      formula.hidden = false;
      math(formula, card.formula);
    } else {
      formula.hidden = true;
      formula.replaceChildren();
    }
    if (card.text) {
      text.hidden = false;
      text.textContent = card.text;
    } else {
      text.hidden = true;
      text.textContent = '';
    }

    const notation = $('card-notation');
    if (card.notation) {
      notation.hidden = false;
      renderNotation(notation, card.notation);
    } else {
      notation.hidden = true;
      notation.replaceChildren();
    }

    $('card-prev').disabled = index === 0;
    $('card-next').disabled = index === deck.length - 1;
    setFlipped(false);
  }

  function start() {
    deck = cardsOf(selectedSections());
    if (!deck.length) return;
    index = 0;
    show('screen-cards');
    renderCard();
  }

  function step(delta) {
    const next = index + delta;
    if (next < 0 || next >= deck.length) return;
    index = next;
    renderCard();
  }

  function mix() {
    if (deck.length < 2) return;
    const current = deck[index];
    deck = shuffle(deck);
    index = 0;
    if (deck[0] === current && deck.length > 1) {
      [deck[0], deck[1]] = [deck[1], deck[0]];
    }
    renderCard();
  }

  function toggle() {
    setFlipped(!flipped);
  }

  function setChecks(mode) {
    document.querySelectorAll('#cards-topic-list input').forEach(input => {
      input.checked = mode === 'all' || (mode === 'date' && isLecture(input.value));
    });
    updateCount();
  }

  function initialize() {
    if (!$('btn-cards') || !allFormulas().length) return;
    $('btn-cards').addEventListener('click', () => {
      buildTopics();
      show('screen-cards-topics');
    });
    document.querySelectorAll('[data-cards-back]').forEach(button => {
      button.addEventListener('click', () => show(button.dataset.cardsBack));
    });
    $('cards-select-all').addEventListener('click', () => setChecks('all'));
    $('cards-select-date').addEventListener('click', () => setChecks('date'));
    $('cards-play').addEventListener('click', start);
    $('flip-card').addEventListener('click', toggle);
    $('flip-card').addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggle();
      }
    });
    $('card-prev').addEventListener('click', () => step(-1));
    $('card-next').addEventListener('click', () => step(1));
    $('card-shuffle').addEventListener('click', mix);
    document.addEventListener('keydown', event => {
      if (!$('screen-cards').classList.contains('active')) return;
      if (event.target.closest('button')) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        step(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize);
  else initialize();
})();
