const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const state = {
  cards: [],
  images: {},
  theme: 'midnight',
  ratio: 'square',
  selected: 0,
  zoom: 66,
  fontScale: 100
};

const sample = {
  title: '2026 여름휴가 장거리 운전 전 자동차 점검',
  text: '여름휴가를 자동차로 떠난다면 숙소와 여행지만큼 중요한 것이 출발 전 차량 점검입니다.\n\n타이어 공기압과 마모 상태를 확인하세요. 차량 권장 공기압은 운전석 도어 안쪽 스티커나 사용설명서에서 확인할 수 있습니다.\n\n냉각수는 엔진이 완전히 식은 상태에서 보조 탱크의 눈금을 확인합니다. 누수 흔적이나 반복적인 부족 현상이 있으면 정비가 필요합니다.\n\n배터리 단자 부식, 시동 지연, 실내등 밝기 저하는 배터리 성능 저하의 신호일 수 있습니다.\n\n브레이크 소음이나 제동 시 떨림이 느껴지면 출발 전에 정비업체 점검을 받으세요.\n\n와이퍼, 워셔액, 전조등과 방향지시등도 폭우와 야간 운전에 대비해 확인해야 합니다.\n\n경고등이 켜졌거나 차량 상태가 평소와 다르다면 무리하게 장거리 운전을 시작하지 않는 것이 안전합니다.'
};

function cleanText(text) {
  return text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

function sentences(text) {
  return cleanText(text)
    .split(/(?<=[.!?。]|다\.)\s+|\n+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 15);
}

function shortTitle(sentence, index) {
  let value = sentence.replace(/^[-–—•#\d.\s]+/, '').replace(/[.!?]$/, '');
  if (value.length > 32) value = `${value.slice(0, 31)}…`;
  return index === 0 ? value : (value.split(/[,:｜|]/)[0] || value);
}

function newCard(data) {
  return {
    ...data,
    imageId: '',
    imageLayout: 'top',
    imagePosition: 'center',
    imageDim: 38
  };
}

function buildCards(title, text, count) {
  const list = sentences(text);
  const body = list.length ? list : [text];
  const cards = [newCard({
    kicker: 'BLOG SUMMARY',
    title: title || shortTitle(body[0], 0) || '블로그 핵심 요약',
    body: '핵심 내용을 카드뉴스로 빠르게 확인하세요.'
  })];
  const usable = Math.max(1, count - 2);
  for (let index = 0; index < usable; index += 1) {
    const start = Math.floor(index * body.length / usable);
    const end = Math.max(start + 1, Math.floor((index + 1) * body.length / usable));
    const chunk = body.slice(start, end);
    const lead = chunk[0] || body[index % body.length];
    cards.push(newCard({
      kicker: `POINT ${String(index + 1).padStart(2, '0')}`,
      title: shortTitle(lead, index + 1),
      body: chunk.slice(0, 3).join('\n').slice(0, 230)
    }));
  }
  cards.push(newCard({
    kicker: 'CHECK LIST',
    title: '저장하고 필요할 때 다시 확인하세요',
    body: '핵심 내용을 실천한 뒤 원문에서 세부 조건과 최신 정보를 다시 확인하세요.'
  }));
  return cards.slice(0, count);
}

function esc(value = '') {
  return String(value).replace(/[&<>"']/g, (match) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  }[match]));
}

function selectedCard() {
  return state.cards[state.selected] || null;
}

function imageMarkup(card) {
  if (!card.imageId || !state.images[card.imageId]) return '';
  const src = state.images[card.imageId];
  const position = card.imagePosition || 'center';
  if (card.imageLayout === 'background') {
    return `<div class="card-bg-wrap"><img class="card-image" src="${src}" alt="" style="object-position:center ${position};"><span class="card-image-overlay"></span></div>`;
  }
  return `<div class="card-image-top"><img class="card-image" src="${src}" alt="" style="object-position:center ${position};"></div>`;
}

function render() {
  const stage = $('#cardStage');
  stage.innerHTML = '';
  state.cards.forEach((card, index) => {
    const hasImage = Boolean(card.imageId && state.images[card.imageId]);
    const layoutClass = hasImage ? `image-${card.imageLayout || 'top'}` : '';
    const element = document.createElement('article');
    element.className = `news-card theme-${state.theme} ${state.ratio} ${layoutClass} ${index === state.selected ? 'selected' : ''}`;
    element.style.setProperty('--scale', state.zoom / 100);
    element.style.setProperty('--font-scale', state.fontScale / 100);
    element.dataset.index = index;
    element.innerHTML = `
      <div class="card-inner" style="--image-dim:${(card.imageDim ?? 38) / 100}">
        ${imageMarkup(card)}
        <span class="decor one"></span>
        <span class="decor two"></span>
        <div class="card-content">
          <div class="card-kicker">${esc(card.kicker)}</div>
          <div class="card-title" contenteditable="true" data-field="title">${esc(card.title)}</div>
          <div class="card-body" contenteditable="true" data-field="body">${esc(card.body)}</div>
          <div class="card-footer">
            <span><strong>${esc($('#brandName').value || 'DimeComm')}</strong><br><span class="card-source">${esc($('#blogUrl').value || 'blog card news')}</span></span>
            <span class="card-number">${String(index + 1).padStart(2, '0')}</span>
          </div>
        </div>
      </div>`;
    element.addEventListener('click', () => selectCard(index));
    element.querySelectorAll('[contenteditable]').forEach((node) => {
      node.addEventListener('input', () => {
        state.cards[index][node.dataset.field] = node.innerText.trim();
        save();
      });
    });
    stage.appendChild(element);
  });
  applyToggles();
  updateImageControls();
  save();
}

function selectCard(index) {
  state.selected = index;
  $$('.news-card').forEach((item) => item.classList.toggle('selected', Number(item.dataset.index) === index));
  updateImageControls();
  save();
}

function applyToggles() {
  const showNumber = $('#showNumber').checked;
  const showSource = $('#showSource').checked;
  const showDecor = $('#showDecor').checked;
  $$('.card-number').forEach((item) => { item.style.display = showNumber ? '' : 'none'; });
  $$('.card-source').forEach((item) => { item.style.display = showSource ? '' : 'none'; });
  $$('.decor').forEach((item) => { item.style.display = showDecor ? '' : 'none'; });
}

function updateImageControls() {
  const card = selectedCard();
  const hasCard = Boolean(card);
  const hasImage = Boolean(card?.imageId && state.images[card.imageId]);
  $('#selectedCardLabel').textContent = hasCard ? `${state.selected + 1}번 카드` : '카드 없음';
  $('#imageUploadBtn').disabled = !hasCard;
  $('#applyImageAllBtn').disabled = !hasImage || state.cards.length < 2;
  $('#removeImageBtn').disabled = !hasImage;
  $('#imageLayout').disabled = !hasImage;
  $('#imagePosition').disabled = !hasImage;
  $('#imageDim').disabled = !hasImage || card?.imageLayout !== 'background';
  $('#imagePreviewBox').classList.toggle('hidden', !hasImage);
  if (hasImage) $('#imagePreview').src = state.images[card.imageId];
  if (card) {
    $('#imageLayout').value = card.imageLayout || 'top';
    $('#imagePosition').value = card.imagePosition || 'center';
    $('#imageDim').value = card.imageDim ?? 38;
    $('#imageDimValue').textContent = `${card.imageDim ?? 38}%`;
  } else {
    $('#imagePreview').removeAttribute('src');
  }
}

function makeImageId() {
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('사진 파일을 읽지 못했습니다.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('지원하지 않는 이미지 형식입니다.'));
      image.onload = () => {
        const maxSide = 1600;
        const ratio = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.max(1, Math.round(image.naturalWidth * ratio));
        const height = Math.max(1, Math.round(image.naturalHeight * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadImage(file) {
  const card = selectedCard();
  if (!card) return status('먼저 카드뉴스를 생성하고 카드를 선택하세요.', true);
  if (!file?.type.startsWith('image/')) return status('이미지 파일을 선택하세요.', true);
  if (file.size > 12 * 1024 * 1024) return status('사진은 12MB 이하만 사용할 수 있습니다.', true);
  status('사진을 최적화하는 중입니다…');
  try {
    const dataUrl = await compressImage(file);
    const previousImageId = card.imageId;
    const imageId = makeImageId();
    state.images[imageId] = dataUrl;
    card.imageId = imageId;
    card.imageLayout ||= 'top';
    card.imagePosition ||= 'center';
    card.imageDim ??= 38;
    cleanupImage(previousImageId);
    $('#imageUpload').value = '';
    render();
    status(`${state.selected + 1}번 카드에 사진을 넣었습니다.`);
  } catch (error) {
    status(error.message || '사진을 처리하지 못했습니다.', true);
  }
}

function cleanupImage(imageId) {
  if (!imageId) return;
  const isUsed = state.cards.some((card) => card.imageId === imageId);
  if (!isUsed) delete state.images[imageId];
}

function removeSelectedImage() {
  const card = selectedCard();
  if (!card?.imageId) return;
  const imageId = card.imageId;
  card.imageId = '';
  cleanupImage(imageId);
  render();
  status(`${state.selected + 1}번 카드의 사진을 제거했습니다.`);
}

function applySelectedImageToAll() {
  const card = selectedCard();
  if (!card?.imageId || !state.images[card.imageId]) return;
  state.cards.forEach((target) => {
    target.imageId = card.imageId;
    target.imageLayout = card.imageLayout || 'top';
    target.imagePosition = card.imagePosition || 'center';
    target.imageDim = card.imageDim ?? 38;
  });
  render();
  status('선택한 사진과 배치 설정을 모든 카드에 적용했습니다.');
}

function save() {
  const payload = {
    state,
    title: $('#sourceTitle').value,
    text: $('#sourceText').value,
    url: $('#blogUrl').value,
    brand: $('#brandName').value,
    showNumber: $('#showNumber').checked,
    showSource: $('#showSource').checked,
    showDecor: $('#showDecor').checked
  };
  try {
    localStorage.setItem('blog2card', JSON.stringify(payload));
    $('#saveState').textContent = '자동 저장됨';
  } catch (error) {
    $('#saveState').textContent = '사진 용량으로 저장 제한';
  }
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem('blog2card'));
    if (!data) return;
    Object.assign(state, data.state || {});
    state.images ||= {};
    state.cards = (state.cards || []).map((card) => ({
      imageId: '', imageLayout: 'top', imagePosition: 'center', imageDim: 38, ...card
    }));
    $('#sourceTitle').value = data.title || '';
    $('#sourceText').value = data.text || '';
    $('#blogUrl').value = data.url || '';
    $('#brandName').value = data.brand || 'DimeComm';
    $('#showNumber').checked = data.showNumber ?? true;
    $('#showSource').checked = data.showSource ?? true;
    $('#showDecor').checked = data.showDecor ?? true;
    $('#ratio').value = state.ratio;
    $('#zoom').value = state.zoom;
    $('#zoomValue').textContent = `${state.zoom}%`;
    $('#fontScale').value = state.fontScale;
    $$('.theme').forEach((button) => button.classList.toggle('active', button.dataset.theme === state.theme));
    updateCount();
    if (state.cards.length) {
      state.selected = Math.min(state.selected || 0, state.cards.length - 1);
      $('#emptyState').classList.add('hidden');
      $('#cardStage').classList.remove('hidden');
      render();
    } else {
      updateImageControls();
    }
  } catch (error) {
    console.warn(error);
  }
}

function updateCount() {
  const count = $('#sourceText').value.length;
  $('#charCount').textContent = `${count.toLocaleString('ko-KR')}자`;
}

async function fetchUrl() {
  const url = $('#blogUrl').value.trim();
  if (!url) return status('URL을 입력하세요.', true);
  status('페이지를 분석하는 중입니다…');
  const proxies = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
    `https://r.jina.ai/http://${url.replace(/^https?:\/\//, '')}`
  ];
  for (const proxy of proxies) {
    try {
      const response = await fetch(proxy);
      if (!response.ok) throw new Error();
      const raw = await response.text();
      let title = '';
      let text = '';
      if (proxy.includes('allorigins')) {
        const documentNode = new DOMParser().parseFromString(raw, 'text/html');
        title = documentNode.querySelector('h1')?.innerText || documentNode.title;
        documentNode.querySelectorAll('script,style,nav,footer,aside,form').forEach((node) => node.remove());
        text = [...documentNode.querySelectorAll('article p,main p,.post-body p,.entry-content p')]
          .map((node) => node.innerText).join('\n\n') || documentNode.body.innerText;
      } else {
        title = (raw.match(/^#\s+(.+)$/m) || [])[1] || '';
        text = raw.replace(/^Title:.*$/m, '').replace(/^URL Source:.*$/m, '')
          .replace(/^Markdown Content:.*$/m, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '')
          .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^#{1,6}\s+/gm, '');
      }
      text = cleanText(text).slice(0, 18000);
      if (text.length < 120) throw new Error();
      $('#sourceTitle').value = title.trim();
      $('#sourceText').value = text;
      updateCount();
      save();
      return status('본문을 불러왔습니다. 내용을 확인한 뒤 생성하세요.');
    } catch (error) {
      // 다음 방식으로 재시도합니다.
    }
  }
  return status('자동 불러오기에 실패했습니다. 본문을 직접 붙여넣어 주세요.', true);
}

function status(message, error = false) {
  const element = $('#status');
  element.textContent = message;
  element.style.color = error ? '#c2413b' : '#4b5563';
}

async function waitForImages(element) {
  const images = [...element.querySelectorAll('img')];
  await Promise.all(images.map((image) => {
    if (image.complete) return Promise.resolve();
    return new Promise((resolve) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
    });
  }));
}

async function cardCanvas(element) {
  if (!window.html2canvas) throw new Error('이미지 변환 라이브러리를 불러오지 못했습니다.');
  const inner = element.querySelector('.card-inner');
  await waitForImages(inner);
  return html2canvas(inner, {
    scale: 1,
    useCORS: true,
    backgroundColor: null,
    width: 1080,
    height: state.ratio === 'square' ? 1080 : state.ratio === 'portrait' ? 1350 : 1920,
    windowWidth: 1200,
    logging: false
  });
}

async function downloadCurrent() {
  if (!state.cards.length) return status('먼저 카드뉴스를 생성하세요.', true);
  status('PNG를 만드는 중입니다…');
  try {
    const canvas = await cardCanvas($$('.news-card')[state.selected]);
    const link = document.createElement('a');
    link.download = `cardnews-${String(state.selected + 1).padStart(2, '0')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    status('PNG 다운로드를 시작했습니다.');
  } catch (error) {
    status(error.message, true);
  }
}

async function downloadAll() {
  if (!state.cards.length) return status('먼저 카드뉴스를 생성하세요.', true);
  if (!window.JSZip) return status('ZIP 라이브러리를 불러오지 못했습니다.', true);
  status('전체 카드를 만드는 중입니다…');
  try {
    const zip = new JSZip();
    for (let index = 0; index < state.cards.length; index += 1) {
      status(`${index + 1}/${state.cards.length} 카드 변환 중…`);
      const canvas = await cardCanvas($$('.news-card')[index]);
      zip.file(`cardnews-${String(index + 1).padStart(2, '0')}.png`, canvas.toDataURL('image/png').split(',')[1], { base64: true });
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.download = 'blog-cardnews.zip';
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status('ZIP 다운로드를 시작했습니다.');
  } catch (error) {
    status(error.message, true);
  }
}

$('#sampleBtn').addEventListener('click', () => {
  $('#sourceTitle').value = sample.title;
  $('#sourceText').value = sample.text;
  updateCount();
  save();
});
$('#sourceText').addEventListener('input', () => { updateCount(); save(); });
['sourceTitle', 'blogUrl', 'brandName'].forEach((id) => {
  $(`#${id}`).addEventListener('input', () => {
    if (state.cards.length) render();
    save();
  });
});
$('#fetchBtn').addEventListener('click', fetchUrl);
$('#generateBtn').addEventListener('click', () => {
  const text = $('#sourceText').value.trim();
  if (text.length < 60) return status('본문을 60자 이상 입력하세요.', true);
  state.cards = buildCards($('#sourceTitle').value.trim(), text, Number($('#cardCount').value));
  state.images = {};
  state.selected = 0;
  $('#emptyState').classList.add('hidden');
  $('#cardStage').classList.remove('hidden');
  render();
  return status(`${state.cards.length}장의 카드뉴스를 생성했습니다.`);
});
$('#ratio').addEventListener('change', (event) => { state.ratio = event.target.value; render(); });
$('#zoom').addEventListener('input', (event) => {
  state.zoom = Number(event.target.value);
  $('#zoomValue').textContent = `${state.zoom}%`;
  $$('.news-card').forEach((item) => item.style.setProperty('--scale', state.zoom / 100));
  save();
});
$('#fontScale').addEventListener('input', (event) => {
  state.fontScale = Number(event.target.value);
  $$('.news-card').forEach((item) => item.style.setProperty('--font-scale', state.fontScale / 100));
  save();
});
$$('.theme').forEach((button) => {
  button.addEventListener('click', () => {
    $$('.theme').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    state.theme = button.dataset.theme;
    render();
  });
});
['showNumber', 'showSource', 'showDecor'].forEach((id) => {
  $(`#${id}`).addEventListener('change', () => { applyToggles(); save(); });
});
$('#imageUploadBtn').addEventListener('click', () => {
  if (!state.cards.length) return status('먼저 카드뉴스를 생성하세요.', true);
  return $('#imageUpload').click();
});
$('#imageUpload').addEventListener('change', (event) => uploadImage(event.target.files?.[0]));
$('#removeImageBtn').addEventListener('click', removeSelectedImage);
$('#applyImageAllBtn').addEventListener('click', applySelectedImageToAll);
$('#imageLayout').addEventListener('change', (event) => {
  const card = selectedCard();
  if (!card) return;
  card.imageLayout = event.target.value;
  render();
});
$('#imagePosition').addEventListener('change', (event) => {
  const card = selectedCard();
  if (!card) return;
  card.imagePosition = event.target.value;
  render();
});
$('#imageDim').addEventListener('input', (event) => {
  const card = selectedCard();
  if (!card) return;
  card.imageDim = Number(event.target.value);
  $('#imageDimValue').textContent = `${card.imageDim}%`;
  const inner = $$('.news-card')[state.selected]?.querySelector('.card-inner');
  inner?.style.setProperty('--image-dim', card.imageDim / 100);
  save();
});
$('#downloadCurrentBtn').addEventListener('click', downloadCurrent);
$('#downloadAllBtn').addEventListener('click', downloadAll);
$('#resetBtn').addEventListener('click', () => {
  if (!confirm('현재 프로젝트를 초기화할까요?')) return;
  localStorage.removeItem('blog2card');
  location.reload();
});

load();
