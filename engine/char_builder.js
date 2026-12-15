(() => {
  if (typeof AGY !== 'object' || !AGY.mod) return;

  const DEFAULT_CHAR = {
    name: 'Mochi',
    body: 'cat',
    ears: 'pointy',
    eyes: 'sparkle',
    mouth: 'cat',
    accessory: 'headphones',
    bodyColor: '#fff8ef',
    accentColor: 'theme',
    cheekColor: '#fb7185',
    customQuips: ''
  };

  const PARTS = {
    body: ['cat', 'fox', 'bunny', 'bot', 'ghost', 'slime'],
    ears: ['none', 'pointy', 'round', 'floppy', 'antenna', 'horns'],
    eyes: ['sparkle', 'happy', 'chill', 'visor', 'star', 'sleepy'],
    mouth: ['smile', 'cat', 'open', 'smirk', 'none'],
    accessory: ['none', 'headphones', 'halo', 'crown', 'glasses', 'bow', 'cap']
  };

  const BODY_SWATCHES = [
    '#fff8ef', '#ffdce8', '#fef0c7', '#e8e0ff', '#d9fbe8',
    '#e0f2fe', '#2d2542', '#1e293b', '#312e81', '#47384f'
  ];

  const ACCENT_SWATCHES = [
    'theme', '#fbbf24', '#38bdf8', '#f472b6',
    '#a78bfa', '#34d399', '#fb7185', '#f97316'
  ];

  const CHEEK_SWATCHES = [
    'none', '#fb7185', '#f472b6', '#fda4af', '#fb923c', '#38bdf8'
  ];

  const STARTER_TEMPLATES = [
    {
      id: 'mochi',
      labelKey: 'builder.tpl.mochi',
      char: {
        name: 'Mochi',
        body: 'cat',
        ears: 'pointy',
        eyes: 'sparkle',
        mouth: 'cat',
        accessory: 'headphones',
        bodyColor: '#fff8ef',
        accentColor: 'theme',
        cheekColor: '#fb7185',
        customQuips: ''
      }
    },
    {
      id: 'kitsune',
      labelKey: 'builder.tpl.kitsune',
      char: {
        name: 'Kitsune',
        body: 'fox',
        ears: 'pointy',
        eyes: 'chill',
        mouth: 'smirk',
        accessory: 'bow',
        bodyColor: '#fef0c7',
        accentColor: '#f97316',
        cheekColor: '#fb7185',
        customQuips: ''
      }
    },
    {
      id: 'bitbot',
      labelKey: 'builder.tpl.bitbot',
      char: {
        name: 'BitBot',
        body: 'bot',
        ears: 'antenna',
        eyes: 'visor',
        mouth: 'smile',
        accessory: 'cap',
        bodyColor: '#1e293b',
        accentColor: '#38bdf8',
        cheekColor: 'none',
        customQuips: ''
      }
    },
    {
      id: 'wisp',
      labelKey: 'builder.tpl.wisp',
      char: {
        name: 'Wisp',
        body: 'ghost',
        ears: 'none',
        eyes: 'star',
        mouth: 'open',
        accessory: 'halo',
        bodyColor: '#312e81',
        accentColor: '#a78bfa',
        cheekColor: '#f472b6',
        customQuips: ''
      }
    }
  ];

  const RANDOM_NAMES = [
    'Mochi', 'Kitsune', 'BitBot', 'Wisp', 'Nori', 'Pixel',
    'Boba', 'Yuzu', 'Kuma', 'Nova', 'Lumi', 'Pochi'
  ];

  const BODY_SET = new Set(PARTS.body);
  const EARS_SET = new Set(PARTS.ears);
  const EYES_SET = new Set(PARTS.eyes);
  const MOUTH_SET = new Set(PARTS.mouth);
  const ACC_SET = new Set(PARTS.accessory);
  const HEX_RE = /^#[0-9a-fA-F]{6}$/;

  function stripUnsafe(str) {
    return String(str || '').replace(/[<>"'`&]/g, '');
  }

  function sanitizeChar(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const body = BODY_SET.has(src.body) ? src.body : DEFAULT_CHAR.body;
    const ears = EARS_SET.has(src.ears) ? src.ears : DEFAULT_CHAR.ears;
    const eyes = EYES_SET.has(src.eyes) ? src.eyes : DEFAULT_CHAR.eyes;
    const mouth = MOUTH_SET.has(src.mouth) ? src.mouth : DEFAULT_CHAR.mouth;
    const accessory = ACC_SET.has(src.accessory) ? src.accessory : DEFAULT_CHAR.accessory;

    const rawBodyColor = typeof src.bodyColor === 'string' ? src.bodyColor.trim() : '';
    const bodyColor = HEX_RE.test(rawBodyColor) ? rawBodyColor.toLowerCase() : DEFAULT_CHAR.bodyColor;

    const rawAccent = typeof src.accentColor === 'string' ? src.accentColor.trim() : '';
    const accentColor = rawAccent === 'theme'
      ? 'theme'
      : (HEX_RE.test(rawAccent) ? rawAccent.toLowerCase() : DEFAULT_CHAR.accentColor);

    const hasCheek = typeof src.cheekColor === 'string';
    const rawCheek = hasCheek ? src.cheekColor.trim() : '';
    const cheekColor = (rawCheek === 'none' || (hasCheek && rawCheek === ''))
      ? 'none'
      : (HEX_RE.test(rawCheek) ? rawCheek.toLowerCase() : DEFAULT_CHAR.cheekColor);

    const name = typeof src.name === 'string'
      ? stripUnsafe(src.name).trim().slice(0, 24)
      : DEFAULT_CHAR.name;

    const customQuips = typeof src.customQuips === 'string'
      ? stripUnsafe(src.customQuips).slice(0, 500)
      : DEFAULT_CHAR.customQuips;

    return {
      name,
      body,
      ears,
      eyes,
      mouth,
      accessory,
      bodyColor,
      accentColor,
      cheekColor,
      customQuips
    };
  }

  function parseCustomQuips(raw) {
    if (typeof raw !== 'string' || !raw) return [];
    const lines = raw.split(/[\r\n|]+/);
    const out = [];
    for (let i = 0; i < lines.length && out.length < 8; i++) {
      const cleaned = lines[i].replace(/[<>"'`]/g, '').trim().slice(0, 60).trim();
      if (cleaned) out.push(cleaned);
    }
    return out;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randomizeChar() {
    const body = pick(PARTS.body);
    let earPool = PARTS.ears;
    if (body === 'bot') earPool = ['antenna', 'antenna', 'none', 'horns', 'round'];
    else if (body === 'ghost' || body === 'slime') earPool = ['none', 'none', 'horns', 'round', 'pointy'];
    else if (body === 'bunny') earPool = ['floppy', 'floppy', 'pointy', 'round'];

    const bodyColor = pick(BODY_SWATCHES);
    const accentPool = ACCENT_SWATCHES.filter((c) => c !== bodyColor);
    const accentColor = pick(accentPool);
    const cheekColor = body === 'bot' && Math.random() < 0.65 ? 'none' : pick(CHEEK_SWATCHES);

    return sanitizeChar({
      name: pick(RANDOM_NAMES),
      body,
      ears: pick(earPool),
      eyes: pick(PARTS.eyes),
      mouth: pick(PARTS.mouth),
      accessory: pick(PARTS.accessory),
      bodyColor,
      accentColor,
      cheekColor,
      customQuips: ''
    });
  }

  /* Cel-shading color math: cool plum shadows & warm cream highlights */
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return '#' + ((1 << 24) | (clampByte(r) << 16) | (clampByte(g) << 8) | clampByte(b)).toString(16).slice(1);
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
  }

  function getPalette(bodyColor, accent, body) {
    const rgb = hexToRgb(bodyColor);
    const luma = 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
    const isDark = luma < 118;
    const onDarkFace = body === 'bot' || isDark;
    return {
      body: bodyColor,
      accent,
      isDark,
      onDarkFace,
      ink: isDark ? '#0c1022' : '#241934',
      faceInk: onDarkFace ? '#f8fafc' : '#241934',
      irisDark: onDarkFace ? '#e2e8f0' : '#241934',
      irisGlow: accent,
      shade: mixHex(bodyColor, '#2b1b47', isDark ? 0.36 : 0.16),
      deepShade: mixHex(bodyColor, '#1b1130', isDark ? 0.48 : 0.26),
      hi: mixHex(bodyColor, '#fffdf9', isDark ? 0.24 : 0.58),
      bangs: mixHex(bodyColor, '#2e1d4a', isDark ? 0.14 : 0.07),
      innerEar: isDark ? '#e888a8' : '#fda4af',
      cream: isDark ? '#ede9f6' : '#fffdf9',
      rim: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.52)'
    };
  }

  function renderTail(body, p) {
    const sw = 'stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
    if (body === 'cat') {
      return `<g class="agy-pet-tail">`
        + `<path d="M84 95 C102 93 114 78 109 63 C106 56 97 59 99 66 C102 75 95 84 82 86 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M107 62 C105 58 99 60 100 65 C101 68 105 70 108 69 C110 66 109 63 107 62 Z" fill="${p.accent}" opacity="0.9"/>`
        + `<path d="M86 92 C98 90 105 81 105 72" fill="none" stroke="${p.shade}" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`
        + `</g>`;
    }
    if (body === 'fox') {
      return `<g class="agy-pet-tail">`
        + `<path d="M82 96 C106 94 120 75 113 55 C107 49 97 55 95 62 C91 71 86 78 78 83 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M104 54 C112 54 115 62 111 71 C106 67 101 66 96 68 C97 60 100 55 104 54 Z" fill="${p.cream}"/>`
        + `<path d="M86 91 C101 88 109 78 109 69" fill="none" stroke="${p.shade}" stroke-width="2.8" stroke-linecap="round" opacity="0.65"/>`
        + `</g>`;
    }
    if (body === 'bunny') {
      return `<g class="agy-pet-tail">`
        + `<circle cx="93" cy="96" r="10" fill="${p.cream}" stroke="${p.ink}" ${sw}/>`
        + `<circle cx="90" cy="93" r="3.4" fill="#ffffff" opacity="0.7"/>`
        + `</g>`;
    }
    if (body === 'bot') {
      return `<g class="agy-pet-tail">`
        + `<path d="M85 88 L104 82 L100 96 L85 98 Z" fill="${p.shade}" stroke="${p.ink}" ${sw}/>`
        + `<circle cx="98" cy="89" r="3.5" fill="${p.accent}"/>`
        + `<circle cx="98" cy="89" r="1.4" fill="#ffffff"/>`
        + `</g>`;
    }
    if (body === 'ghost') {
      return `<g class="agy-pet-tail">`
        + `<circle cx="105" cy="88" r="5.5" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.6" opacity="0.88"/>`
        + `<circle cx="103.5" cy="86.5" r="1.8" fill="#ffffff" opacity="0.85"/>`
        + `<circle cx="113" cy="74" r="3.4" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.2" opacity="0.75"/>`
        + `</g>`;
    }
    if (body === 'slime') {
      return `<g class="agy-pet-tail">`
        + `<path d="M106 86 C106 80 112 73 114 82 C116 88 111 93 107 91 C105 90 106 88 106 86 Z" fill="${p.body}" stroke="${p.ink}" stroke-width="2.8" stroke-linejoin="round"/>`
        + `<circle cx="109.5" cy="83.5" r="1.6" fill="#ffffff" opacity="0.85"/>`
        + `</g>`;
    }
    return '<g class="agy-pet-tail"></g>';
  }

  function renderEars(ears, p) {
    const sw = 'stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
    if (ears === 'pointy') {
      return `<g class="agy-pet-ears">`
        + `<path d="M31 44 C26 28 28 13 36 11 C44 12 51 22 52 31 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M34 38 C32 27 33 19 37 17 C42 18 46 25 47 32 Z" fill="${p.innerEar}" opacity="0.82"/>`
        + `<path d="M97 44 C102 28 100 13 92 11 C84 12 77 22 76 31 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M94 38 C96 27 95 19 91 17 C86 18 82 25 81 32 Z" fill="${p.innerEar}" opacity="0.82"/>`
        + `</g>`;
    }
    if (ears === 'round') {
      return `<g class="agy-pet-ears">`
        + `<circle cx="34" cy="30" r="13" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<circle cx="34" cy="30" r="7" fill="${p.innerEar}" opacity="0.78"/>`
        + `<circle cx="31.5" cy="26.5" r="2.2" fill="#ffffff" opacity="0.55"/>`
        + `<circle cx="94" cy="30" r="13" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<circle cx="94" cy="30" r="7" fill="${p.innerEar}" opacity="0.78"/>`
        + `<circle cx="91.5" cy="26.5" r="2.2" fill="#ffffff" opacity="0.55"/>`
        + `</g>`;
    }
    if (ears === 'floppy') {
      return `<g class="agy-pet-ears">`
        + `<path d="M32 36 C16 36 11 56 17 72 C22 78 31 73 32 58 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M28 45 C20 47 18 59 21 67 C24 70 28 65 28 55 Z" fill="${p.innerEar}" opacity="0.72"/>`
        + `<path d="M96 36 C112 36 117 56 111 72 C106 78 97 73 96 58 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M100 45 C108 47 110 59 107 67 C104 70 100 65 100 55 Z" fill="${p.innerEar}" opacity="0.72"/>`
        + `</g>`;
    }
    if (ears === 'antenna') {
      return `<g class="agy-pet-ears">`
        + `<path d="M46 28 Q39 17 36 13" fill="none" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round"/>`
        + `<circle cx="35" cy="12" r="5.5" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.8"/>`
        + `<circle cx="33.5" cy="10.2" r="1.8" fill="#ffffff"/>`
        + `<path d="M82 28 Q89 17 92 13" fill="none" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round"/>`
        + `<circle cx="93" cy="12" r="5.5" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.8"/>`
        + `<circle cx="91.5" cy="10.2" r="1.8" fill="#ffffff"/>`
        + `</g>`;
    }
    if (ears === 'horns') {
      return `<g class="agy-pet-ears">`
        + `<path d="M38 30 C27 23 26 11 35 10 C37 16 42 22 47 26 Z" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M33 17 Q37 19 40 22" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.65"/>`
        + `<path d="M90 30 C101 23 102 11 93 10 C91 16 86 22 81 26 Z" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M95 17 Q91 19 88 22" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.65"/>`
        + `</g>`;
    }
    return '<g class="agy-pet-ears"></g>';
  }

  function renderTorsoAndHead(body, p) {
    const sw = 'stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
    const rimArc = p.isDark
      ? `<path d="M38 35 C46 28 56 26 64 26 C72 26 82 28 90 35" fill="none" stroke="${p.rim}" stroke-width="2" stroke-linecap="round"/>`
      : '';

    if (body === 'slime') {
      return ''
        + `<path d="M64 28 C90 28 105 44 106 72 C107 96 94 113 64 113 C34 113 21 96 22 72 C23 44 38 28 64 28 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M26 84 C32 103 46 111 64 111 C82 111 96 103 102 84 C91 96 78 100 64 100 C50 100 37 96 26 84 Z" fill="${p.shade}" opacity="0.82"/>`
        + `<path d="M34 52 C37 40 46 34 56 33" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" opacity="0.68"/>`
        + `<circle cx="32" cy="60" r="2.6" fill="#ffffff" opacity="0.68"/>`
        + `<path d="M58 84 L50 79 C48 83 48 88 51 90 L58 86 Z" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.4" stroke-linejoin="round"/>`
        + `<path d="M70 84 L78 79 C80 83 80 88 77 90 L70 86 Z" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.4" stroke-linejoin="round"/>`
        + `<circle cx="64" cy="85" r="3.6" fill="${p.cream}" stroke="${p.ink}" stroke-width="2.4"/>`
        + rimArc;
    }

    if (body === 'ghost') {
      return ''
        + `<path d="M64 24 C86 24 98 37 99 58 L99 107 Q90 99 82 108 Q73 115 64 106 Q55 115 46 108 Q38 99 29 107 L29 58 C30 37 42 24 64 24 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M31 76 C40 84 52 87 64 87 C76 87 88 84 97 76 L97 104 Q89 97 82 105 Q73 112 64 104 Q55 112 46 105 Q39 97 31 104 Z" fill="${p.shade}" opacity="0.58"/>`
        + `<path d="M62 24 Q60 15 69 16 Q66 20 68 24" fill="${p.body}" stroke="${p.ink}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<path d="M40 78 Q64 90 88 78 L84 85 Q64 95 44 85 Z" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.6" stroke-linejoin="round"/>`
        + `<circle cx="64" cy="86" r="4.2" fill="#fbbf24" stroke="${p.ink}" stroke-width="2.4"/>`
        + `<path d="M42 35 Q50 30 58 33" fill="none" stroke="${p.hi}" stroke-width="3" stroke-linecap="round" opacity="0.72"/>`
        + `<path d="M70 33 Q78 30 85 35" fill="none" stroke="${p.hi}" stroke-width="3" stroke-linecap="round" opacity="0.62"/>`
        + rimArc;
    }

    if (body === 'bot') {
      return ''
        + `<ellipse cx="52" cy="111" rx="9.5" ry="5.2" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<ellipse cx="76" cy="111" rx="9.5" ry="5.2" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M44 80 C41 92 43 107 52 109 L76 109 C85 107 87 92 84 80 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M45 96 C52 104 76 104 83 96 L80 107 L48 107 Z" fill="${p.shade}" opacity="0.8"/>`
        + `<rect x="55" y="88" width="18" height="11" rx="5.5" fill="#0f172a" stroke="${p.ink}" stroke-width="2.4"/>`
        + `<circle cx="64" cy="93.5" r="3.4" fill="${p.accent}"/>`
        + `<circle cx="63" cy="92.5" r="1.2" fill="#ffffff"/>`
        + `<circle cx="27" cy="54" r="6" fill="${p.accent}" stroke="${p.ink}" stroke-width="3"/>`
        + `<circle cx="101" cy="54" r="6" fill="${p.accent}" stroke="${p.ink}" stroke-width="3"/>`
        + `<path d="M64 24 C86 24 100 35 100 54 C100 71 90 82 64 82 C38 82 28 71 28 54 C28 35 42 24 64 24 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M31 62 C36 74 48 80 64 80 C80 80 92 74 97 62 C92 70 80 76 64 76 C48 76 36 70 31 62 Z" fill="${p.shade}" opacity="0.72"/>`
        + `<rect x="35" y="36" width="58" height="39" rx="16" fill="#0f172a" stroke="${p.ink}" stroke-width="3"/>`
        + `<path d="M42 42 Q50 39 58 41" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2.8" stroke-linecap="round"/>`
        + `<path d="M46 30 Q64 26 82 30" fill="none" stroke="${p.hi}" stroke-width="3" stroke-linecap="round" opacity="0.65"/>`
        + rimArc;
    }

    /* Chibi feet + cute miniature hoodie/cape torso for cat, fox, bunny */
    const feet = ''
      + `<ellipse cx="52" cy="111" rx="9.5" ry="5.4" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
      + `<ellipse cx="76" cy="111" rx="9.5" ry="5.4" fill="${p.body}" stroke="${p.ink}" ${sw}/>`;

    let torso = '';
    if (body === 'fox') {
      torso = ''
        + `<path d="M44 80 C39 94 42 108 52 109 L76 109 C86 108 89 94 84 80 Z" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M52 81 L64 97 L76 81 Z" fill="${p.cream}" stroke="${p.ink}" stroke-width="2.4" stroke-linejoin="round"/>`
        + `<path d="M44 98 C52 105 76 105 84 98 L81 107 L47 107 Z" fill="${p.deepShade}" opacity="0.25"/>`
        + `<path d="M57 85 L64 90 L71 85" fill="none" stroke="${p.ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<circle cx="64" cy="91" r="3.4" fill="#fbbf24" stroke="${p.ink}" stroke-width="2.2"/>`;
    } else if (body === 'bunny') {
      torso = ''
        + `<path d="M44 80 C39 94 42 108 52 109 L76 109 C86 108 89 94 84 80 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M45 90 Q64 98 83 90 L83 105 Q64 112 45 105 Z" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.6" stroke-linejoin="round"/>`
        + `<circle cx="64" cy="97" r="3.2" fill="${p.cream}" stroke="${p.ink}" stroke-width="2"/>`;
    } else {
      /* cat cozy hoodie + collar bell */
      torso = ''
        + `<path d="M44 80 C39 94 42 108 52 109 L76 109 C86 108 89 94 84 80 Z" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<ellipse cx="64" cy="97" rx="11" ry="8.5" fill="${p.cream}" opacity="0.92"/>`
        + `<path d="M46 82 Q64 91 82 82" fill="none" stroke="${p.ink}" stroke-width="2.8" stroke-linecap="round"/>`
        + `<circle cx="64" cy="86.5" r="4.2" fill="#fbbf24" stroke="${p.ink}" stroke-width="2.4"/>`
        + `<circle cx="62.8" cy="85.2" r="1.2" fill="#ffffff"/>`;
    }

    /* Chubby-cheeked anime chibi head */
    let head = '';
    if (body === 'fox') {
      head = ''
        + `<path d="M64 24 C85 24 98 35 99 52 L106 59 L97 65 C93 76 82 82 64 82 C46 82 35 76 31 65 L22 59 L29 52 C30 35 43 24 64 24 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M32 61 Q48 72 64 68 Q80 72 96 61 C91 75 79 80 64 80 C49 80 37 75 32 61 Z" fill="${p.cream}" opacity="0.94"/>`
        + `<path d="M34 68 C43 77 53 80 64 80 C75 80 85 77 94 68 C86 74 75 77 64 77 C53 77 42 74 34 68 Z" fill="${p.shade}" opacity="0.58"/>`
        + `<path d="M64 31 L68 37 L64 41 L60 37 Z" fill="${p.accent}" opacity="0.9"/>`;
    } else {
      head = ''
        + `<path d="M64 24 C85 24 98 35 100 54 C102 69 92 81 64 82 C36 81 26 69 28 54 C30 35 43 24 64 24 Z" fill="${p.body}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M31 64 C36 75 48 80 64 80 C80 80 92 75 97 64 C90 72 78 76 64 76 C50 76 38 72 31 64 Z" fill="${p.shade}" opacity="0.72"/>`;
    }

    /* Soft anime chibi bangs/forehead tuft + glossy highlight arcs */
    const bangs = ''
      + `<path d="M46 27 Q54 37 59 29 Q64 38 70 29 Q75 37 82 27" fill="none" stroke="${p.shade}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>`
      + `<path d="M43 34 Q51 29 59 32" fill="none" stroke="${p.hi}" stroke-width="3.2" stroke-linecap="round" opacity="0.82"/>`
      + `<path d="M69 32 Q77 29 85 34" fill="none" stroke="${p.hi}" stroke-width="3.2" stroke-linecap="round" opacity="0.72"/>`
      + rimArc;

    return feet + torso + head + bangs;
  }

  function renderCheeks(cheekColor) {
    if (!cheekColor || cheekColor === 'none') return '';
    return ''
      + `<ellipse cx="38" cy="65" rx="8.5" ry="4.4" fill="${cheekColor}" opacity="0.32"/>`
      + `<ellipse cx="38" cy="65" rx="5.2" ry="2.4" fill="${cheekColor}" opacity="0.52"/>`
      + `<path d="M35 66.5 L37.2 63.5 M39 66.5 L41.2 63.5" stroke="${cheekColor}" stroke-width="1.5" stroke-linecap="round" opacity="0.68"/>`
      + `<ellipse cx="90" cy="65" rx="8.5" ry="4.4" fill="${cheekColor}" opacity="0.32"/>`
      + `<ellipse cx="90" cy="65" rx="5.2" ry="2.4" fill="${cheekColor}" opacity="0.52"/>`
      + `<path d="M87 66.5 L89.2 63.5 M91 66.5 L93.2 63.5" stroke="${cheekColor}" stroke-width="1.5" stroke-linecap="round" opacity="0.68"/>`;
  }

  function renderAnimeEye(cx, cy, p) {
    const baseFill = p.onDarkFace ? '#1e293b' : '#241934';
    const lashStroke = p.onDarkFace ? p.accent : '#241934';
    const lowerFill = p.accent;
    return ''
      + `<ellipse cx="${cx}" cy="${cy}" rx="7.2" ry="8.8" fill="${baseFill}"/>`
      + `<path d="M${cx - 5.6} ${cy + 2.2} A6.2 6.6 0 0 0 ${cx + 5.6} ${cy + 2.2} Q${cx} ${cy + 5.4} ${cx - 5.6} ${cy + 2.2} Z" fill="${lowerFill}" opacity="0.92"/>`
      + `<path d="M${cx - 8.2} ${cy - 3.6} Q${cx} ${cy - 10.6} ${cx + 8.2} ${cy - 3.6}" fill="none" stroke="${lashStroke}" stroke-width="2.9" stroke-linecap="round"/>`
      + `<circle cx="${cx + 2.4}" cy="${cy - 3.2}" r="2.7" fill="#ffffff"/>`
      + `<circle cx="${cx - 2.6}" cy="${cy + 3.4}" r="1.25" fill="#ffffff" opacity="0.92"/>`;
  }

  function renderEyes(eyes, p) {
    const strokeCol = p.faceInk;
    if (eyes === 'happy') {
      return `<g class="agy-pet-eyes">`
        + `<path d="M40 57 Q48 46 56 57" fill="none" stroke="${strokeCol}" stroke-width="3.4" stroke-linecap="round"/>`
        + `<path d="M39 55 L36.5 52.5 M89 55 L91.5 52.5" stroke="${strokeCol}" stroke-width="2.2" stroke-linecap="round"/>`
        + `<path d="M72 57 Q80 46 88 57" fill="none" stroke="${strokeCol}" stroke-width="3.4" stroke-linecap="round"/>`
        + `</g>`;
    }
    if (eyes === 'chill') {
      return `<g class="agy-pet-eyes">`
        + `<path d="M41.5 52.5 A6.6 7.5 0 0 0 54.5 52.5 Z" fill="${p.onDarkFace ? '#1e293b' : '#241934'}"/>`
        + `<path d="M43 54.5 A5.2 4.8 0 0 0 53 54.5 Z" fill="${p.accent}" opacity="0.9"/>`
        + `<path d="M39.5 52.2 L56.5 52.8" stroke="${strokeCol}" stroke-width="3.2" stroke-linecap="round"/>`
        + `<circle cx="49.8" cy="54.8" r="1.7" fill="#ffffff"/>`
        + `<path d="M73.5 52.5 A6.6 7.5 0 0 0 86.5 52.5 Z" fill="${p.onDarkFace ? '#1e293b' : '#241934'}"/>`
        + `<path d="M75 54.5 A5.2 4.8 0 0 0 85 54.5 Z" fill="${p.accent}" opacity="0.9"/>`
        + `<path d="M71.5 52.8 L88.5 52.2" stroke="${strokeCol}" stroke-width="3.2" stroke-linecap="round"/>`
        + `<circle cx="81.8" cy="54.8" r="1.7" fill="#ffffff"/>`
        + `</g>`;
    }
    if (eyes === 'visor') {
      return `<g class="agy-pet-eyes">`
        + `<rect x="36" y="45" width="56" height="19" rx="9.5" fill="#0b1124" stroke="${p.ink}" stroke-width="3"/>`
        + `<rect x="39" y="48" width="50" height="13" rx="6.5" fill="none" stroke="${p.accent}" stroke-width="1.8" opacity="0.8"/>`
        + `<path d="M45 55 Q49 50 53 55" fill="none" stroke="${p.accent}" stroke-width="3" stroke-linecap="round"/>`
        + `<path d="M75 55 Q79 50 83 55" fill="none" stroke="${p.accent}" stroke-width="3" stroke-linecap="round"/>`
        + `<path d="M43 49 L49 49" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.55"/>`
        + `</g>`;
    }
    if (eyes === 'star') {
      return `<g class="agy-pet-eyes">`
        + `<path d="M48 44 L50.8 51.6 L58.4 54.5 L50.8 57.4 L48 65 L45.2 57.4 L37.6 54.5 L45.2 51.6 Z" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.2" stroke-linejoin="round"/>`
        + `<circle cx="48" cy="54.5" r="2.4" fill="#ffffff"/>`
        + `<path d="M80 44 L82.8 51.6 L90.4 54.5 L82.8 57.4 L80 65 L77.2 57.4 L69.6 54.5 L77.2 51.6 Z" fill="${p.accent}" stroke="${p.ink}" stroke-width="2.2" stroke-linejoin="round"/>`
        + `<circle cx="80" cy="54.5" r="2.4" fill="#ffffff"/>`
        + `</g>`;
    }
    if (eyes === 'sleepy') {
      return `<g class="agy-pet-eyes">`
        + `<path d="M40.5 54.5 Q48 60.5 55.5 54.5" fill="none" stroke="${strokeCol}" stroke-width="3.2" stroke-linecap="round"/>`
        + `<path d="M72.5 54.5 Q80 60.5 87.5 54.5" fill="none" stroke="${strokeCol}" stroke-width="3.2" stroke-linecap="round"/>`
        + `<path d="M41 51.5 Q48 49.5 54.5 51.5" fill="none" stroke="${strokeCol}" stroke-width="1.6" stroke-linecap="round" opacity="0.5"/>`
        + `<path d="M73.5 51.5 Q80 49.5 87 51.5" fill="none" stroke="${strokeCol}" stroke-width="1.6" stroke-linecap="round" opacity="0.5"/>`
        + `</g>`;
    }
    return `<g class="agy-pet-eyes">${renderAnimeEye(48, 54.5, p)}${renderAnimeEye(80, 54.5, p)}</g>`;
  }

  function renderMouth(mouth, p) {
    if (mouth === 'none') return '';
    const ink = p.faceInk;
    if (mouth === 'cat') {
      return `<polygon points="61.6,61.8 66.4,61.8 64,64.4" fill="#fb7185"/>`
        + `<path d="M55.5 66.2 Q59.7 71.2 64 66.4 Q68.3 71.2 72.5 66.2" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    if (mouth === 'open') {
      return `<path d="M56.5 64.5 H71.5 Q71.5 74.2 64 74.2 Q56.5 74.2 56.5 64.5 Z" fill="#4c1d3d" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>`
        + `<path d="M59.2 71 Q64 67.5 68.8 71 Q64 73.6 59.2 71 Z" fill="#fb7185"/>`;
    }
    if (mouth === 'smirk') {
      return `<path d="M57 68 Q65 69.5 72.5 64" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`
        + `<polygon points="68.5,66.2 70.6,65.2 70.2,68.6" fill="#ffffff"/>`;
    }
    return `<path d="M56.5 65.8 Q64 71.8 71.5 65.8" fill="none" stroke="${ink}" stroke-width="2.7" stroke-linecap="round"/>`;
  }

  function renderStateExpressions(eyes, mouth, p) {
    const ink = p.faceInk;
    const defExpr = `<g class="agy-expr-default">${renderEyes(eyes, p)}${renderMouth(mouth, p)}</g>`;

    const workExpr = `<g class="agy-expr-working">`
      + `<path d="M40 43.5 L55.5 46.8" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`
      + `<path d="M88 43.5 L72.5 46.8" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`
      + renderAnimeEye(48.5, 55, p)
      + renderAnimeEye(79.5, 55, p)
      + `<path d="M59 67.5 Q64 65.5 69 67.5" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`
      + `<path d="M95 36 C95 36 101 44.5 101 48.2 A6 6 0 0 1 89 48.2 C89 44.5 95 36 95 36 Z" fill="#7dd3fc" stroke="${p.ink}" stroke-width="2.3" stroke-linejoin="round"/>`
      + `<circle cx="93.2" cy="46.8" r="1.5" fill="#ffffff"/>`
      + `</g>`;

    const doneExpr = `<g class="agy-expr-done">`
      + `<path d="M39.5 56.5 Q48 45 56.5 56.5" fill="none" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/>`
      + `<path d="M71.5 56.5 Q80 45 88.5 56.5" fill="none" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/>`
      + `<path d="M55.5 64 H72.5 Q72.5 75.5 64 75.5 Q55.5 75.5 55.5 64 Z" fill="#4c1d3d" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>`
      + `<path d="M58.8 71.8 Q64 67.8 69.2 71.8 Q64 74.8 58.8 71.8 Z" fill="#fb7185"/>`
      + `</g>`;

    const sleepExpr = `<g class="agy-expr-sleeping">`
      + `<path d="M40.5 54 Q48 61.2 55.5 54" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`
      + `<path d="M72.5 54 Q80 61.2 87.5 54" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`
      + `<ellipse cx="64" cy="67.5" rx="3.2" ry="2.4" fill="#fb7185" stroke="${ink}" stroke-width="2"/>`
      + `<g class="agy-pet-sleep-bubble">`
      + `<circle cx="77" cy="66" r="8" fill="rgba(186,230,253,0.78)" stroke="${p.ink}" stroke-width="2.4"/>`
      + `<path d="M73.5 62.5 Q76 60 79.5 61.5" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>`
      + `</g>`
      + `</g>`;

    const pokeExpr = `<g class="agy-expr-poke">`
      + `<path d="M41 48 L54 55 L41 62" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="M87 48 L74 55 L87 62" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="M56 68 Q60 64.5 64 68 Q68 71.5 72 68" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`
      + `<path d="M33 67 L36 62.5 M37.5 67 L40.5 62.5 M42 67 L45 62.5" stroke="#fb7185" stroke-width="2" stroke-linecap="round"/>`
      + `<path d="M83 67 L86 62.5 M87.5 67 L90.5 62.5 M92 67 L95 62.5" stroke="#fb7185" stroke-width="2" stroke-linecap="round"/>`
      + `</g>`;

    return defExpr + workExpr + doneExpr + sleepExpr + pokeExpr;
  }

  function renderPaws(body, p) {
    const pawFill = body === 'bot' ? p.accent : p.body;
    const sw = 'stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
    return `<g class="agy-pet-paws">`
      + `<g class="agy-pet-paw-l">`
      + `<ellipse cx="42" cy="91" rx="7.2" ry="6.2" fill="${pawFill}" stroke="${p.ink}" ${sw}/>`
      + `<circle cx="42" cy="92.2" r="2.1" fill="${p.innerEar}" opacity="0.72"/>`
      + `</g>`
      + `<g class="agy-pet-paw-r">`
      + `<ellipse cx="86" cy="91" rx="7.2" ry="6.2" fill="${pawFill}" stroke="${p.ink}" ${sw}/>`
      + `<circle cx="86" cy="92.2" r="2.1" fill="${p.innerEar}" opacity="0.72"/>`
      + `</g>`
      + `</g>`;
  }

  function renderAccessory(accessory, p) {
    if (accessory === 'none') return '';
    const sw = 'stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
    if (accessory === 'headphones') {
      return `<g class="agy-pet-acc">`
        + `<path d="M24 54 C24 18 104 18 104 54" fill="none" stroke="${p.ink}" stroke-width="7.5" stroke-linecap="round"/>`
        + `<path d="M24 54 C24 18 104 18 104 54" fill="none" stroke="${p.accent}" stroke-width="3.6" stroke-linecap="round"/>`
        + `<rect x="17" y="45" width="12" height="22" rx="6" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<rect x="99" y="45" width="12" height="22" rx="6" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<circle cx="23" cy="52" r="2" fill="#ffffff" opacity="0.8"/>`
        + `<circle cx="105" cy="52" r="2" fill="#ffffff" opacity="0.8"/>`
        + `</g>`;
    }
    if (accessory === 'halo') {
      return `<g class="agy-pet-acc">`
        + `<ellipse cx="64" cy="13" rx="22" ry="6" fill="none" stroke="${p.ink}" stroke-width="6.5"/>`
        + `<ellipse cx="64" cy="13" rx="22" ry="6" fill="none" stroke="${p.accent}" stroke-width="3.4"/>`
        + `<path d="M51 10.5 Q64 8.5 77 10.5" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>`
        + `</g>`;
    }
    if (accessory === 'crown') {
      return `<g class="agy-pet-acc">`
        + `<path d="M44 29 L47 11 L57 19 L64 8 L71 19 L81 11 L84 29 Z" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<circle cx="64" cy="22" r="3.2" fill="#ffffff" stroke="${p.ink}" stroke-width="1.8"/>`
        + `<circle cx="47" cy="10.5" r="2.3" fill="#fffdf9" stroke="${p.ink}" stroke-width="1.8"/>`
        + `<circle cx="81" cy="10.5" r="2.3" fill="#fffdf9" stroke="${p.ink}" stroke-width="1.8"/>`
        + `</g>`;
    }
    if (accessory === 'glasses') {
      return `<g class="agy-pet-acc">`
        + `<circle cx="48" cy="55" r="12" fill="rgba(255,255,255,0.16)" stroke="${p.ink}" stroke-width="4.2"/>`
        + `<circle cx="48" cy="55" r="12" fill="none" stroke="${p.accent}" stroke-width="2.2"/>`
        + `<circle cx="80" cy="55" r="12" fill="rgba(255,255,255,0.16)" stroke="${p.ink}" stroke-width="4.2"/>`
        + `<circle cx="80" cy="55" r="12" fill="none" stroke="${p.accent}" stroke-width="2.2"/>`
        + `<line x1="60" y1="55" x2="68" y2="55" stroke="${p.ink}" stroke-width="3"/>`
        + `<path d="M41 49 L45 45 M73 49 L77 45" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.72"/>`
        + `</g>`;
    }
    if (accessory === 'bow') {
      return `<g class="agy-pet-acc">`
        + `<path d="M86 30 L72 20 C69 26 70 34 76 37 Z" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M89 31 L104 22 C106 29 104 37 97 39 Z" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<circle cx="87.5" cy="31" r="4.8" fill="${p.cream}" stroke="${p.ink}" stroke-width="2.8"/>`
        + `</g>`;
    }
    if (accessory === 'cap') {
      return `<g class="agy-pet-acc">`
        + `<path d="M32 37 C34 16 94 16 96 37 Z" fill="${p.accent}" stroke="${p.ink}" ${sw}/>`
        + `<path d="M29 37 Q64 31 106 40 Q68 44 29 37 Z" fill="${p.cream}" stroke="${p.ink}" stroke-width="2.8" stroke-linejoin="round"/>`
        + `<circle cx="64" cy="19" r="3.4" fill="${p.cream}" stroke="${p.ink}" stroke-width="2.4"/>`
        + `<path d="M46 27 Q64 22 82 27" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.5"/>`
        + `</g>`;
    }
    return '';
  }

  function renderSparkles(p) {
    return `<g class="agy-pet-sparkles">`
      + `<path d="M18 14 L20.4 20.6 L27 23 L20.4 25.4 L18 32 L15.6 25.4 L9 23 L15.6 20.6 Z" fill="#fbbf24" stroke="${p.ink}" stroke-width="1.8" stroke-linejoin="round"/>`
      + `<path d="M110 12 L112.2 18.2 L118.4 20.4 L112.2 22.6 L110 28.8 L107.8 22.6 L101.6 20.4 L107.8 18.2 Z" fill="#fbbf24" stroke="${p.ink}" stroke-width="1.8" stroke-linejoin="round"/>`
      + `<circle cx="14" cy="40" r="2.8" fill="#fef08a" stroke="${p.ink}" stroke-width="1.4"/>`
      + `<circle cx="115" cy="39" r="2.4" fill="${p.accent}" stroke="${p.ink}" stroke-width="1.4"/>`
      + `</g>`;
  }

  function renderSvg(charConfig) {
    const c = sanitizeChar(charConfig);
    const accent = c.accentColor === 'theme' ? 'var(--agy-pet-primary)' : c.accentColor;
    const p = getPalette(c.bodyColor, accent, c.body);

    const shadow = `<ellipse class="agy-pet-shadow" cx="64" cy="118" rx="28" ry="5.2" fill="rgba(18,12,34,0.24)"/>`;
    const tail = renderTail(c.body, p);
    const ears = renderEars(c.ears, p);
    const body = renderTorsoAndHead(c.body, p);
    const cheeks = renderCheeks(c.cheekColor);
    const exprs = renderStateExpressions(c.eyes, c.mouth, p);
    const paws = renderPaws(c.body, p);
    const acc = renderAccessory(c.accessory, p);
    const sparkles = renderSparkles(p);

    return `<svg viewBox="0 0 128 128" width="100%" height="100%" aria-hidden="true">${shadow}<g class="agy-pet-body">${tail}${ears}${body}${cheeks}${exprs}${paws}${acc}${sparkles}</g></svg>`;
  }

  AGY.mod.charBuilder = {
    DEFAULT_CHAR,
    PARTS,
    BODY_SWATCHES,
    ACCENT_SWATCHES,
    CHEEK_SWATCHES,
    STARTER_TEMPLATES,
    sanitizeChar,
    parseCustomQuips,
    randomizeChar,
    renderSvg
  };
})();
