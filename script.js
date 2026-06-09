/**
 * VoiceLapor — script.js
 * Web Speech API dengan deteksi bahasa Indonesia (id-ID)
 * Fitur: rekam suara, append teks, status real-time, submit + reset
 */

'use strict';

/* =====================================================
   1. SPEECH RECOGNITION SETUP
   ===================================================== */

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let currentRecognition = null; // instance aktif
let activeBtn           = null; // tombol mic yang sedang aktif
let activeInput         = null; // input/textarea yang sedang diisi

/* =====================================================
   2. DOM REFERENCES
   ===================================================== */

const elNoSupport   = document.getElementById('noSupport');
const elFormCard    = document.getElementById('formCard');
const elResultCard  = document.getElementById('resultCard');

const elInputNama   = document.getElementById('inputNama');
const elInputDesk   = document.getElementById('inputDesk');

const elMicNama     = document.getElementById('micNama');
const elMicDesk     = document.getElementById('micDesk');

const elHintNama    = document.getElementById('hintNama');
const elHintDesk    = document.getElementById('hintDesk');

const elStatusDot   = document.getElementById('statusDot');
const elStatusText  = document.getElementById('statusText');
const elCharCount   = document.getElementById('charCount');

const elBtnClear    = document.getElementById('btnClear');
const elBtnSubmit   = document.getElementById('btnSubmit');

const elResNama     = document.getElementById('resNama');
const elResDesk     = document.getElementById('resDesk');
const elResTime     = document.getElementById('resTime');
const elBtnLagi     = document.getElementById('btnLagi');

/* =====================================================
   3. BROWSER SUPPORT CHECK
   ===================================================== */

if (!SpeechRecognition) {
  elNoSupport.removeAttribute('hidden');
  // Disable mic buttons but keep form functional
  elMicNama.disabled = true;
  elMicDesk.disabled = true;
  elMicNama.title = 'Browser tidak mendukung Web Speech API';
  elMicDesk.title = 'Browser tidak mendukung Web Speech API';
  elMicNama.style.opacity = '0.35';
  elMicDesk.style.opacity = '0.35';
  elMicNama.style.cursor  = 'not-allowed';
  elMicDesk.style.cursor  = 'not-allowed';
}

/* =====================================================
   4. STATUS HELPERS
   ===================================================== */

/**
 * @param {'idle'|'listening'|'done'|'error'} state
 * @param {string} message
 */
function setStatus(state, message) {
  const messages = {
    idle:      'Siap digunakan',
    listening: 'Mendengarkan...',
    done:      'Selesai direkam',
    error:     message || 'Terjadi kesalahan'
  };

  // Remove all state classes
  elStatusDot.className = 'status-dot';

  if (state === 'listening') {
    elStatusDot.classList.add('is-listening');
  } else if (state === 'done') {
    elStatusDot.classList.add('is-done');
  } else if (state === 'error') {
    elStatusDot.classList.add('is-error');
  }

  elStatusText.textContent = messages[state];

  // Auto-reset to idle after done/error
  if (state === 'done' || state === 'error') {
    setTimeout(() => {
      elStatusDot.className = 'status-dot';
      elStatusText.textContent = messages.idle;
    }, 2500);
  }
}

/**
 * Update character count display based on active field or total.
 */
function updateCharCount() {
  const namaLen = elInputNama.value.length;
  const deskLen = elInputDesk.value.length;
  const total   = namaLen + deskLen;

  if (total > 0) {
    elCharCount.textContent = `${total} karakter`;
  } else {
    elCharCount.textContent = '';
  }
}

/* =====================================================
   5. HINT HELPERS
   ===================================================== */

function setHint(hintEl, text, type = '') {
  hintEl.textContent   = text;
  hintEl.className     = 'field-hint' + (type ? ` is-${type}` : '');
}

function clearHint(hintEl) {
  hintEl.textContent = '';
  hintEl.className   = 'field-hint';
}

/* =====================================================
   6. STOP ALL RECOGNITION
   ===================================================== */

function stopAll() {
  if (currentRecognition) {
    try { currentRecognition.abort(); } catch (_) {}
    currentRecognition = null;
  }

  if (activeBtn) {
    activeBtn.classList.remove('listening');
    activeBtn = null;
  }

  activeInput = null;
  setStatus('idle');
}

/* =====================================================
   7. START RECOGNITION
   ===================================================== */

/**
 * @param {HTMLInputElement|HTMLTextAreaElement} inputEl
 * @param {HTMLButtonElement} btnEl
 * @param {HTMLElement} hintEl
 */
function startRecognition(inputEl, btnEl, hintEl) {
  if (!SpeechRecognition) return;

  // Toggle off if clicking same active button
  if (activeBtn === btnEl) {
    stopAll();
    return;
  }

  // Stop any previous session first
  stopAll();

  const isTextarea    = inputEl.tagName === 'TEXTAREA';
  const textAtStart   = inputEl.value.trim();

  // Create new recognition instance
  const rec = new SpeechRecognition();
  rec.lang            = 'id-ID';       // Bahasa Indonesia
  rec.continuous      = false;         // Stop auto after silence
  rec.interimResults  = true;          // Show live transcript
  rec.maxAlternatives = 1;

  currentRecognition = rec;
  activeBtn          = btnEl;
  activeInput        = inputEl;

  btnEl.classList.add('listening');
  setStatus('listening');
  clearHint(hintEl);

  /* ----- Event: start ----- */
  rec.onstart = () => {
    setHint(hintEl, '🎙 Bicara sekarang dalam Bahasa Indonesia...', 'info');
    inputEl.placeholder = isTextarea
      ? 'Mendengarkan suara Anda...'
      : 'Mendengarkan...';
  };

  /* ----- Event: result ----- */
  rec.onresult = (event) => {
    const result     = event.results[0];
    const transcript = result[0].transcript;
    const isFinal    = result.isFinal;
    const confidence = result[0].confidence;

    if (isTextarea) {
      // Append mode: gabungkan dengan teks sebelumnya
      const separator = textAtStart ? ' ' : '';
      inputEl.value   = textAtStart + separator + transcript;
    } else {
      // Replace mode: ganti isi input
      inputEl.value = transcript;
    }

    updateCharCount();

    if (isFinal) {
      const pct = confidence > 0
        ? ` (akurasi: ${Math.round(confidence * 100)}%)`
        : '';
      setHint(hintEl, `✓ Berhasil direkam${pct}`, 'info');
      setStatus('done');
    } else {
      setStatus('listening');
    }
  };

  /* ----- Event: speechend ----- */
  rec.onspeechend = () => {
    // Recognition will fire onend shortly
  };

  /* ----- Event: error ----- */
  rec.onerror = (event) => {
    const errorMessages = {
      'no-speech':      'Tidak ada suara yang terdeteksi. Coba lagi.',
      'audio-capture':  'Mikrofon tidak ditemukan. Periksa perangkat Anda.',
      'not-allowed':    'Izin mikrofon ditolak. Klik ikon kunci di address bar untuk mengizinkan.',
      'network':        'Koneksi internet diperlukan untuk mengenali suara.',
      'aborted':        null, // user-triggered, silent
      'service-not-allowed': 'Layanan pengenalan suara tidak tersedia.',
    };

    const msg = errorMessages[event.error];
    if (msg !== null) {
      setHint(hintEl, msg, 'error');
      setStatus('error', msg);
    }

    btnEl.classList.remove('listening');
    if (activeBtn === btnEl) activeBtn = null;
    currentRecognition = null;

    // Restore placeholder
    inputEl.placeholder = isTextarea
      ? 'Jelaskan kondisi, lokasi, dan gejala masalah secara detail...'
      : 'Cth: Laporan Kerusakan Mesin A3';
  };

  /* ----- Event: end ----- */
  rec.onend = () => {
    btnEl.classList.remove('listening');
    if (activeBtn === btnEl) activeBtn = null;
    currentRecognition = null;

    // Restore placeholder
    inputEl.placeholder = isTextarea
      ? 'Jelaskan kondisi, lokasi, dan gejala masalah secara detail...'
      : 'Cth: Laporan Kerusakan Mesin A3';

    // If no result was set, revert hint
    if (hintEl.textContent.startsWith('🎙')) {
      clearHint(hintEl);
    }
  };

  try {
    rec.start();
  } catch (err) {
    setHint(hintEl, 'Gagal memulai pengenalan suara. Coba lagi.', 'error');
    setStatus('idle');
    btnEl.classList.remove('listening');
    activeBtn = null;
    currentRecognition = null;
  }
}

/* =====================================================
   8. EVENT LISTENERS — MIC BUTTONS
   ===================================================== */

elMicNama.addEventListener('click', () => {
  startRecognition(elInputNama, elMicNama, elHintNama);
});

elMicDesk.addEventListener('click', () => {
  startRecognition(elInputDesk, elMicDesk, elHintDesk);
});

/* =====================================================
   9. EVENT LISTENERS — TEXT INPUTS
   ===================================================== */

elInputNama.addEventListener('input', () => {
  updateCharCount();
  if (elInputNama.value.trim()) clearHint(elHintNama);
});

elInputDesk.addEventListener('input', () => {
  updateCharCount();
  if (elInputDesk.value.trim()) clearHint(elHintDesk);
});

/* =====================================================
   10. CLEAR BUTTON
   ===================================================== */

elBtnClear.addEventListener('click', () => {
  stopAll();
  elInputNama.value = '';
  elInputDesk.value = '';
  clearHint(elHintNama);
  clearHint(elHintDesk);
  updateCharCount();
  setStatus('idle');
  elInputNama.focus();
});

/* =====================================================
   11. SUBMIT BUTTON
   ===================================================== */

elBtnSubmit.addEventListener('click', () => {
  stopAll();

  const nama = elInputNama.value.trim();
  const desk = elInputDesk.value.trim();

  // Validation
  let valid = true;

  if (!nama) {
    setHint(elHintNama, 'Nama laporan tidak boleh kosong.', 'error');
    valid = false;
  }

  if (!desk) {
    setHint(elHintDesk, 'Deskripsi laporan tidak boleh kosong.', 'error');
    valid = false;
  }

  if (!valid) {
    setStatus('error', 'Mohon lengkapi semua field.');
    return;
  }

  // Format waktu WIB
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('id-ID', {
    weekday:  'long',
    day:      '2-digit',
    month:    'long',
    year:     'numeric',
    hour:     '2-digit',
    minute:   '2-digit',
    second:   '2-digit',
    timeZone: 'Asia/Jakarta',
    hour12:   false,
  }).format(now);

  // Populate result card
  elResNama.textContent = nama;
  elResDesk.textContent = desk;
  elResTime.textContent = formatted + ' WIB';

  // Show result, hide form
  elFormCard.hidden    = true;
  elResultCard.hidden  = false;
  elResultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* =====================================================
   12. BUAT LAPORAN BARU
   ===================================================== */

elBtnLagi.addEventListener('click', () => {
  elInputNama.value = '';
  elInputDesk.value = '';
  clearHint(elHintNama);
  clearHint(elHintDesk);
  updateCharCount();
  setStatus('idle');

  elResultCard.hidden = true;
  elFormCard.hidden   = false;
  elFormCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  elInputNama.focus();
});

/* =====================================================
   13. KEYBOARD: ESC cancels active recording
   ===================================================== */

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activeBtn) {
    stopAll();
  }
});

/* =====================================================
   14. INIT
   ===================================================== */

updateCharCount();
