/* سكينة — منطق الواجهة. لا شبكة، لا تتبّع، لا طرف ثالث. */
(function () {
  'use strict';

  var DATA = window.SAKINA_DATA;
  var body = document.body;
  var params = new URLSearchParams(location.search);

  var el = {
    door: document.getElementById('door'),
    doorTitle: document.getElementById('door-title'),
    doorCount: document.getElementById('door-count'),
    start: document.getElementById('start'),
    path: document.getElementById('path'),
    toDoor: document.getElementById('to-door'),
    pos: document.getElementById('pos'),
    dhikr: document.getElementById('dhikr'),
    ringArc: document.getElementById('ring-arc'),
    remaining: document.getElementById('remaining'),
    sheet: document.getElementById('sheet'),
    sheetText: document.getElementById('sheet-text'),
    sheetSource: document.getElementById('sheet-source'),
    sheetRef: document.getElementById('sheet-hadith'),
    sheetLink: document.getElementById('sheet-link'),
    virtueWrap: document.getElementById('virtue-wrap'),
    sheetVirtue: document.getElementById('sheet-virtue'),
    sheetVirtueRef: document.getElementById('sheet-virtue-ref'),
    shareDoor: document.getElementById('share-door'),
    fsDown: document.getElementById('fs-down'),
    fsUp: document.getElementById('fs-up'),
    dots: document.getElementById('dots'),
    modeSwitch: document.getElementById('mode-switch'),
    resume: document.getElementById('resume'),
    end: document.getElementById('end'),
    endLine: document.getElementById('end-line'),
    shareEnd: document.getElementById('share-end'),
    endOther: document.getElementById('end-other'),
    endDoor: document.getElementById('end-door'),
    theme: document.getElementById('theme'),
    digits: document.getElementById('digits'),
    ringWrap: document.querySelector('.ring-wrap'),
    ringCharge: document.getElementById('ring-charge'),
    book: document.getElementById('book'),
    bookText: document.getElementById('book-text'),
    bookChapter: document.getElementById('book-chapter'),
    bookRef: document.getElementById('book-ref'),
    bookLink: document.getElementById('book-link'),
    bookNote: document.getElementById('book-note')
  };

  var R = 27;
  var C = 2 * Math.PI * R;
  el.ringArc.style.strokeDasharray = String(C);
  el.ringCharge.style.strokeDasharray = String(C);
  el.ringCharge.style.strokeDashoffset = String(C);

  /* ---------- شكل الأرقام ----------
     عربي-هندي (٠١٢) افتراضياً، أو لاتيني (012) باختيار المستخدم.
     لا يمرّ عليه أي رابط ولا أي نص ذكر: التحويل يقع على الأعداد وحدها. */
  var DIGITS_KEY = 'sakina.digits';
  var digitsMode = 'ar';
  try {
    var savedDigits = localStorage.getItem(DIGITS_KEY);
    if (savedDigits === 'latin' || savedDigits === 'ar') digitsMode = savedDigits;
  } catch (e) {}
  var urlDigits = params.get('digits');
  if (urlDigits === 'latin' || urlDigits === 'ar') digitsMode = urlDigits;

  function ar(n) {
    var str = String(n);
    if (digitsMode === 'latin') return str;
    return str.replace(/[0-9]/g, function (d) {
      return '٠١٢٣٤٥٦٧٨٩'[Number(d)];
    });
  }

  function digitsLabel() {
    return digitsMode === 'latin' ? '012' : '٠١٢';
  }

  function applyDigits() {
    if (el.digits) el.digits.textContent = digitsLabel();
  }

  function saveDigits() {
    try {
      localStorage.setItem(DIGITS_KEY, digitsMode);
    } catch (e) {}
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  var mode = params.get('mode');
  if (mode !== 'morning' && mode !== 'evening') {
    var h = new Date().getHours();
    mode = h >= 4 && h < 16 ? 'morning' : 'evening';
  }
  body.dataset.mode = mode;

  /* ---------- المظهر ----------
     أ) زجاج صافٍ نهاراً — الافتراضي
     ب) زجاج مصنفر — يختاره المستخدم ولا يُفرض
     ج) زجاج داكن ليلي — تلقائياً بعد المغرب
     «تلقائي» = أ نهاراً وج ليلاً. */
  var THEME_KEY = 'sakina.theme';
  var THEME_CYCLE = ['auto', 'a', 'b', 'c'];
  var THEME_LABEL = { auto: 'تلقائي', a: 'نهار', b: 'مصنفر', c: 'ليلي' };
  var THEME_COLOR = { a: '#f7f2e7', b: '#e7d9ef', c: '#0a0f1c' };
  var themeChoice = 'auto';
  try {
    var savedTheme = localStorage.getItem(THEME_KEY);
    if (THEME_CYCLE.indexOf(savedTheme) >= 0) themeChoice = savedTheme;
  } catch (e) {}
  var urlTheme = params.get('theme');
  if (THEME_CYCLE.indexOf(urlTheme) >= 0) themeChoice = urlTheme;

  /* غروب مراكش: حساب فلكي داخل الجهاز، بلا إنترنت وبلا إذن موقع. */
  var LAT = 31.63;
  var LON = -8.0;
  var NIGHT_AFTER_SUNSET = 20 * 60 * 1000; /* عشرون دقيقة بعد الغروب */

  function sunTimes(date) {
    var rad = Math.PI / 180;
    var dayMs = 86400000;
    var J1970 = 2440588;
    var J2000 = 2451545;
    var lw = rad * -LON;
    var phi = rad * LAT;
    var e = rad * 23.4397;
    var d = date.valueOf() / dayMs - 0.5 + J1970 - J2000;

    function julianCycle(dd, lww) {
      return Math.round(dd - 0.0009 - lww / (2 * Math.PI));
    }
    function approxTransit(Ht, lww, n) {
      return 0.0009 + (Ht + lww) / (2 * Math.PI) + n;
    }
    function solarTransitJ(ds, M, L) {
      return J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    }
    function solarMeanAnomaly(dd) {
      return rad * (357.5291 + 0.98560028 * dd);
    }
    function eclipticLongitude(M) {
      var C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
      var P = rad * 102.9372;
      return M + C + P + Math.PI;
    }
    function declination(L) {
      return Math.asin(Math.sin(e) * Math.sin(L));
    }
    function hourAngle(h, p2, dec) {
      return Math.acos((Math.sin(h) - Math.sin(p2) * Math.sin(dec)) / (Math.cos(p2) * Math.cos(dec)));
    }
    function fromJulian(j) {
      return new Date((j + 0.5 - J1970) * dayMs);
    }

    var n = julianCycle(d, lw);
    var ds = approxTransit(0, lw, n);
    var M = solarMeanAnomaly(ds);
    var L = eclipticLongitude(M);
    var dec = declination(L);
    var Jnoon = solarTransitJ(ds, M, L);
    var w = hourAngle(-0.833 * rad, phi, dec);
    var Jset = solarTransitJ(approxTransit(w, lw, n), M, L);
    var Jrise = Jnoon - (Jset - Jnoon);
    return { rise: fromJulian(Jrise), set: fromJulian(Jset) };
  }

  function localMinutes() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }

  function isNight() {
    try {
      var t = sunTimes(new Date());
      var set = t.set.getTime() + NIGHT_AFTER_SUNSET;
      var rise = t.rise.getTime();
      if (!isFinite(set) || !isFinite(rise)) throw new Error('bad');
      var now = Date.now();
      return now >= set || now < rise;
    } catch (err) {
      /* احتياط: ١٨:٣٠ وما بعدها ليلاً، وقبل الخامسة صباحاً ليلاً */
      var m = localMinutes();
      return m >= 18 * 60 + 30 || m < 5 * 60;
    }
  }

  function resolvedTheme() {
    if (themeChoice !== 'auto') return themeChoice;
    return isNight() ? 'c' : 'a';
  }

  function applyTheme() {
    var t = resolvedTheme();
    body.dataset.theme = t;
    if (el.theme) el.theme.textContent = THEME_LABEL[themeChoice];
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLOR[t]);
  }

  function saveTheme() {
    try {
      localStorage.setItem(THEME_KEY, themeChoice);
    } catch (e) {}
  }

  applyTheme();
  applyDigits();
  /* إعادة الحساب مع كل فتح، وعند تجاوز الغروب أو منتصف الليل والشاشة مفتوحة */
  window.setInterval(applyTheme, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      applyTheme();
      if (!el.path.hidden) requestWakeLock();
    }
  });


  var KEY = 'sakina.v1';
  var state = loadState();

  /* حجم الخط: أربع درجات، محفوظة في الجهاز */
  var FS_KEY = 'sakina.fs';
  var FS_STEPS = [1, 1.14, 1.28, 1.42];
  var fsStep = 0;
  try {
    var savedFs = parseInt(localStorage.getItem(FS_KEY) || '0', 10);
    if (!isNaN(savedFs) && savedFs >= 0 && savedFs < FS_STEPS.length) fsStep = savedFs;
  } catch (e) {}

  function applyFs() {
    document.documentElement.style.setProperty('--fs', String(FS_STEPS[fsStep]));
    el.fsDown.disabled = fsStep <= 0;
    el.fsUp.disabled = fsStep >= FS_STEPS.length - 1;
    try {
      localStorage.setItem(FS_KEY, String(fsStep));
    } catch (e) {}
  }

  /* مشاركة الرابط: مشاركة النظام، وإلا نسخ إلى الحافظة */
  var toastEl = null;
  var toastTimer = null;

  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-on');
    }, 1900);
  }

  function appUrl() {
    return location.origin + location.pathname;
  }

  function copyFallback(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      toast(ok ? 'تم نسخ الرابط' : 'انسخ الرابط من شريط العنوان');
    } catch (e) {
      toast('انسخ الرابط من شريط العنوان');
    }
  }

  function shareApp() {
    var url = appUrl();
    if (navigator.share) {
      navigator
        .share({
          title: 'سكينة — أذكار الصباح والمساء',
          text: 'أذكار الصباح والمساء، بلا إعلانات ولا تتبّع، وتعمل بلا إنترنت.',
          url: url
        })
        .catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        toast('تم نسخ الرابط');
      }, function () {
        copyFallback(url);
      });
      return;
    }
    copyFallback(url);
  }

  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.date === todayKey() && s.modes && s.modes.morning && s.modes.evening) return s;
    } catch (e) {}
    return { date: todayKey(), modes: { morning: { taps: {}, done: [] }, evening: { taps: {}, done: [] } } };
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function m() {
    return state.modes[mode];
  }

  function list() {
    return DATA.items.filter(function (i) {
      return i.times.indexOf(mode) >= 0;
    });
  }

  function textOf(item) {
    return mode === 'evening' && item.eveningText ? item.eveningText : item.text;
  }

  function remainingOf(item) {
    return Math.max(0, item.count - (m().taps[item.id] || 0));
  }

  var index = 0;
  var sheetOpen = false;
  var advanceTimer = null;
  var firstRender = true;

  /* ---------- التنقل ---------- */

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    var items = list();
    if (parts[0] === 'end') return 'end';
    if (parts[0] === 'path' || parts[0] === 'source') {
      var n = parseInt(parts[1], 10);
      index = isNaN(n) ? 0 : Math.min(Math.max(n, 0), Math.max(items.length - 1, 0));
      return parts[0];
    }
    return 'door';
  }

  function setHash(value) {
    try {
      history.replaceState(null, '', '#' + value);
    } catch (e) {
      location.hash = value;
    }
  }

  function render() {
    var name = route();
    if (name === 'door') {
      closeSheet(true);
      el.door.hidden = false;
      el.path.hidden = true;
      el.end.hidden = true;
      releaseWakeLock();
      renderDoor();
      return;
    }
    if (name === 'end') {
      closeSheet(true);
      closeBook();
      releaseWakeLock();
      el.door.hidden = true;
      el.path.hidden = true;
      el.end.hidden = false;
      el.endLine.textContent = mode === 'morning' ? 'تمّت أذكار الصباح' : 'تمّت أذكار المساء';
      el.endOther.textContent = mode === 'morning' ? 'إلى أذكار المساء' : 'إلى أذكار الصباح';
      return;
    }
    el.door.hidden = true;
    el.end.hidden = true;
    el.path.hidden = false;
    requestWakeLock();
    renderPath();
    if (name === 'source') openSheet(firstRender);
    else closeSheet(true);
    firstRender = false;
  }

  /* آخر موضع فيه عمل: أوّل ذكر لم يكتمل */
  function resumeIndex() {
    var items = list();
    for (var i = 0; i < items.length; i++) {
      if (remainingOf(items[i]) > 0) return i;
    }
    return 0;
  }

  function hasProgress() {
    var st = m();
    return Object.keys(st.taps).length > 0 || st.done.length > 0;
  }

  /* إبقاء الشاشة مضاءة على المسار حيث يدعم المتصفح، وبصمت حيث لا يدعم */
  var wakeLock = null;

  function requestWakeLock() {
    try {
      if (!navigator.wakeLock || wakeLock) return;
      navigator.wakeLock.request('screen').then(function (lock) {
        wakeLock = lock;
        lock.addEventListener('release', function () {
          wakeLock = null;
        });
      }, function () {});
    } catch (e) {}
  }

  function releaseWakeLock() {
    try {
      if (wakeLock) {
        wakeLock.release();
        wakeLock = null;
      }
    } catch (e) {}
  }

  function showEnd() {
    closeBook();
    closeSheet(true);
    releaseWakeLock();
    setHash('end');
    el.door.hidden = true;
    el.path.hidden = true;
    el.end.hidden = false;
    el.endLine.textContent = mode === 'morning' ? 'تمّت أذكار الصباح' : 'تمّت أذكار المساء';
    el.endOther.textContent = mode === 'morning' ? 'إلى أذكار المساء' : 'إلى أذكار الصباح';
  }

  function renderDoor() {
    var items = list();
    el.doorTitle.textContent = mode === 'morning' ? 'أذكار الصباح' : 'أذكار المساء';
    el.doorCount.textContent = ar(m().done.length) + ' من ' + ar(items.length);
    el.modeSwitch.textContent = mode === 'morning' ? 'إلى أذكار المساء' : 'إلى أذكار الصباح';
    if (el.resume) {
      var started = hasProgress();
      var finished = m().done.length >= items.length;
      el.resume.hidden = !started || finished;
    }
  }

  /* نقط التقدّم: واحدة لكل ذكر، تمتلئ بما أُتمّ اليوم */
  function renderDots() {
    var items = list();
    var done = m().done;
    if (el.dots.childNodes.length !== items.length) {
      el.dots.textContent = '';
      for (var i = 0; i < items.length; i++) {
        var d = document.createElement('span');
        d.className = 'dot';
        el.dots.appendChild(d);
      }
    }
    for (var j = 0; j < items.length; j++) {
      var node = el.dots.childNodes[j];
      if (!node) continue;
      var isDone = done.indexOf(items[j].id) >= 0;
      node.classList.toggle('is-done', isDone);
      node.classList.toggle('is-now', j === index && !isDone);
    }
  }

  function setMode(next) {
    if (next === mode) return;
    mode = next;
    body.dataset.mode = mode;
    applyTheme();
    try {
      var q = new URLSearchParams(location.search);
      q.set('mode', mode);
      history.replaceState(null, '', location.pathname + '?' + q.toString() + '#door');
    } catch (e) {}
    el.book.hidden = true;
    closeSheet(true);
    index = 0;
    render();
  }

  function renderPath() {
    var items = list();
    var item = items[index];
    if (!item) {
      setHash('door');
      el.door.hidden = false;
      el.path.hidden = true;
      renderDoor();
      return;
    }
    var text = textOf(item);
    el.dhikr.textContent = text;
    el.dhikr.classList.toggle('long', text.length > 250);
    el.pos.textContent = ar(index + 1) + ' من ' + ar(items.length);
    paintRing(item);
    renderDots();
  }

  function paintRing(item) {
    var rem = remainingOf(item);
    var frac = item.count > 1 ? rem / item.count : rem > 0 ? 1 : 0;
    el.ringArc.style.strokeDashoffset = String(C * (1 - frac));
    el.remaining.textContent = ar(rem);
  }

  function go(delta) {
    var items = list();
    var next = index + delta;
    if (next < 0 || next >= items.length) return;
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }
    el.dhikr.classList.add('is-fading');
    setTimeout(function () {
      index = next;
      setHash('path/' + index);
      el.dhikr.classList.remove('is-fading');
      renderPath();
    }, 220);
  }

  function goTo(i) {
    var items = list();
    index = Math.min(Math.max(i, 0), Math.max(items.length - 1, 0));
    setHash('path/' + index);
    el.door.hidden = true;
    el.path.hidden = false;
    renderPath();
  }

  function goDoor() {
    closeBook();
    setHash('door');
    el.door.hidden = false;
    el.path.hidden = true;
    el.end.hidden = true;
    closeSheet(true);
    renderDoor();
  }

  /* ---------- العدّ ---------- */

  function countTap() {
    try {
      if (navigator.vibrate) navigator.vibrate(12);
    } catch (e) {}
    var items = list();
    var item = items[index];
    if (!item) return;
    var taps = (m().taps[item.id] || 0) + 1;
    if (taps >= item.count) {
      m().taps[item.id] = item.count;
      if (m().done.indexOf(item.id) < 0) m().done.push(item.id);
      save();
      paintRing(item);
      advanceTimer = setTimeout(function () {
        advanceTimer = null;
        if (index >= items.length - 1) showEnd();
        else go(1);
      }, 560);
    } else {
      m().taps[item.id] = taps;
      save();
      paintRing(item);
    }
  }

  /* ---------- ورقة المصدر ---------- */

  var ignoreOutside = false;

  function openSheet(instant) {
    var items = list();
    var item = items[index];
    if (!item) return;
    var text = textOf(item);
    el.sheetText.textContent = text;
    el.sheetText.classList.toggle('long', text.length > 250);
    var h = item.hadith;
    el.sheetSource.textContent = '«حصن المسلم» — البند ' + ar(item.n);
    el.sheetRef.textContent = h ? 'الحديث: ' + h.book + ' ' + ar(h.num) + ' — ' + h.grade : '';
    el.sheetRef.hidden = !h;
    el.sheetLink.textContent = item.url.replace('https://', '') + (h ? ' · ' + h.url.replace('https://', '') : '');
    if (item.virtue) {
      el.virtueWrap.hidden = false;
      el.sheetVirtue.textContent = item.virtue.text;
      el.sheetVirtueRef.textContent = item.virtue.ref + ' · ' + item.virtue.url.replace('https://', '');
    } else {
      el.virtueWrap.hidden = true;
    }
    if (!el.sheet.hidden && sheetOpen) return;
    el.sheet.hidden = false;
    sheetOpen = true;
    /* اللمسة التي فتحت الورقة قد تنتهي على الورقة نفسها؛ لا نعدّها ضغطة إغلاق */
    ignoreOutside = true;
    body.classList.add('sheet-open');
    if (instant) {
      el.sheet.classList.add('is-instant');
      el.sheet.classList.add('is-open');
      requestAnimationFrame(function () {
        el.sheet.classList.remove('is-instant');
      });
      return;
    }
    requestAnimationFrame(function () {
      el.sheet.classList.add('is-open');
    });
  }

  function closeSheet(immediate) {
    if (!sheetOpen && el.sheet.hidden) return;
    sheetOpen = false;
    body.classList.remove('sheet-open');
    el.sheet.classList.remove('is-open');
    if (immediate) {
      el.sheet.hidden = true;
      return;
    }
    setTimeout(function () {
      if (!sheetOpen) el.sheet.hidden = true;
    }, 280);
  }

  function dismissSheet() {
    closeSheet();
    if (location.hash.indexOf('#source') === 0) setHash('path/' + index);
  }

  /* أي لمسة خارج الورقة تُغلقها. لا نعتمد على click وحده: الإصبع ينزلق قليلاً
     أثناء اللمسة، فيلغي المتصفح اللمسة ولا يولّد click، فيبدو كأن الضغط لا يستجيب.
     لذلك نُغلق عند pointerup (الفأرة) وعند touchend (اللمس)، ونتجاهل الورقة نفسها. */
  function onOutsideTap(e) {
    if (!sheetOpen || ignoreOutside) return;
    var t = e.target;
    if (t && t.closest && t.closest('.paper')) return;
    dismissSheet();
  }

  /* أوّل ضغطة جديدة على الورقة تُلغي استثناء اللمسة التي فتحتها */
  el.sheet.addEventListener('pointerdown', function () {
    ignoreOutside = false;
  });
  el.sheet.addEventListener('touchstart', function () {
    ignoreOutside = false;
  });

  el.sheet.addEventListener('pointerup', onOutsideTap);
  el.sheet.addEventListener('touchend', onOutsideTap);
  el.sheet.addEventListener('click', onOutsideTap);

  /* ---------- بطاقة الكتاب: ضغط طويل على العدّاد ---------- */

  var bookOpen = false;
  var ignoreOutsideBook = false;
  var chargeTimer = null;
  var ringHold = false;
  var chargeDone = false;
  var lastBook = -1;
  var CHARGE_MS = 2400;

  function openBook() {
    var duas = (window.SAKINA_DUAS && window.SAKINA_DUAS.items) || [];
    if (!duas.length) return;
    var i = Math.floor(Math.random() * duas.length);
    if (duas.length > 1 && i === lastBook) i = (i + 1) % duas.length;
    lastBook = i;
    var d = duas[i];
    el.bookText.textContent = d.text;
    el.bookChapter.textContent = '«' + (d.src || 'حصن المسلم') + '» — ' + d.chapter;
    el.bookRef.textContent = 'المرجع: ' + d.ref;
    el.bookLink.textContent = d.url.replace('https://', '');
    if (d.note) {
      el.bookNote.textContent = d.note;
      el.bookNote.hidden = false;
    } else {
      el.bookNote.textContent = '';
      el.bookNote.hidden = true;
    }
    el.book.hidden = false;
    bookOpen = true;
    ignoreOutsideBook = true;
    body.classList.add('book-open');
    requestAnimationFrame(function () {
      el.book.classList.add('is-open');
    });
  }

  function closeBook() {
    if (!bookOpen) return;
    bookOpen = false;
    body.classList.remove('book-open');
    el.book.classList.remove('is-open');
    setTimeout(function () {
      if (!bookOpen) el.book.hidden = true;
    }, 280);
  }

  function onBookTap(e) {
    if (!bookOpen || ignoreOutsideBook) return;
    var t = e.target;
    if (t && t.closest && t.closest('.book-page')) return;
    closeBook();
  }

  el.book.addEventListener('pointerdown', function () {
    ignoreOutsideBook = false;
  });
  el.book.addEventListener('touchstart', function () {
    ignoreOutsideBook = false;
  });
  el.book.addEventListener('pointerup', onBookTap);
  el.book.addEventListener('touchend', onBookTap);
  el.book.addEventListener('click', onBookTap);

  function startCharge() {
    ringHold = true;
    chargeDone = false;
    el.ringCharge.style.transition = 'none';
    el.ringCharge.style.strokeDashoffset = String(C);
    el.ringWrap.classList.add('is-charging');
    requestAnimationFrame(function () {
      el.ringCharge.style.transition = 'stroke-dashoffset ' + CHARGE_MS + 'ms linear, opacity 200ms ease';
      el.ringCharge.style.strokeDashoffset = '0';
    });
    chargeTimer = setTimeout(function () {
      chargeTimer = null;
      chargeDone = true;
      try {
        if (navigator.vibrate) navigator.vibrate([16, 40, 16]);
      } catch (e) {}
      openBook();
    }, CHARGE_MS);
  }

  function stopCharge() {
    clearTimeout(chargeTimer);
    chargeTimer = null;
    ringHold = false;
    el.ringWrap.classList.remove('is-charging');
    el.ringCharge.style.transition = 'none';
    el.ringCharge.style.strokeDashoffset = String(C);
  }

  /* ---------- اللمس ---------- */

  var pressTimer = null;
  var longPressed = false;
  var moved = false;
  var startX = 0;
  var startY = 0;
  var pressActive = false;
  var gestureDone = false;

  el.path.addEventListener('pointerdown', function (e) {
    gestureDone = false;
    pressActive = false;
    if (sheetOpen || bookOpen) return;
    if (e.target.closest && e.target.closest('.font-btn')) return;
    pressActive = true;
    chargeDone = false;
    el.path.classList.add('is-pressed');
    longPressed = false;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    clearTimeout(pressTimer);
    pressTimer = null;
    if (e.target.closest && e.target.closest('.ring-wrap')) {
      startCharge();
      return;
    }
    pressTimer = setTimeout(function () {
      longPressed = true;
      openSheet();
    }, 520);
  });

  el.path.addEventListener('pointermove', function (e) {
    if (Math.abs(e.clientX - startX) > 12 || Math.abs(e.clientY - startY) > 12) {
      if (ringHold) stopCharge();
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
        moved = true;
      }
    }
  });

  /* نهاية اللمسة: من pointerup، أو من touchend حين يلغي المتصفح المؤشّر
     (الإصبع ينزلق قليلاً فيعتبره المتصفح سحباً للصفحة فيُرسل pointercancel
     بلا موقع، ثم touchend بالموقع الحقيقي). واحدة فقط تُحسب لكل لمسة. */
  function finishGesture(x, y) {
    if (gestureDone || !pressActive) return;
    gestureDone = true;
    pressActive = false;
    el.path.classList.remove('is-pressed');
    var completed = chargeDone;
    if (ringHold) stopCharge();
    clearTimeout(pressTimer);
    pressTimer = null;
    if (sheetOpen || bookOpen) return;
    if (completed) return;
    var dx = x - startX;
    var dy = y - startY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) go(1);
      else go(-1);
      return;
    }
    if (longPressed || moved) return;
    countTap();
  }

  el.path.addEventListener('pointerup', function (e) {
    finishGesture(e.clientX, e.clientY);
  });

  el.path.addEventListener('touchend', function (e) {
    var t = e.changedTouches && e.changedTouches[0];
    if (t) finishGesture(t.clientX, t.clientY);
  });

  el.path.addEventListener('pointercancel', function () {
    /* لا نحسب هنا: الموقع غير معروف، وtouchend يأتي بعدها بالموقع الحقيقي */
    el.path.classList.remove('is-pressed');
    if (ringHold) stopCharge();
    clearTimeout(pressTimer);
    pressTimer = null;
  });

  el.dhikr.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (sheetOpen) {
        closeSheet();
        if (location.hash.indexOf('#source') === 0) setHash('path/' + index);
      }
      return;
    }
    if (el.path.hidden) return;
    if (e.key === 'ArrowLeft') go(1);
    else if (e.key === 'ArrowRight') go(-1);
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      countTap();
    }
  });

  el.start.addEventListener('click', function () {
    var items = list();
    var first = 0;
    for (var i = 0; i < items.length; i++) {
      if (remainingOf(items[i]) > 0) {
        first = i;
        break;
      }
    }
    goTo(first);
  });

  el.toDoor.addEventListener('click', goDoor);

  el.shareDoor.addEventListener('click', shareApp);
  el.shareEnd.addEventListener('click', shareApp);
  el.endDoor.addEventListener('click', goDoor);
  el.endOther.addEventListener('click', function () {
    setMode(mode === 'morning' ? 'evening' : 'morning');
    goDoor();
  });

  el.modeSwitch.addEventListener('click', function () {
    setMode(mode === 'morning' ? 'evening' : 'morning');
  });

  el.fsDown.addEventListener('click', function () {
    if (fsStep > 0) {
      fsStep -= 1;
      applyFs();
    }
  });

  el.fsUp.addEventListener('click', function () {
    if (fsStep < FS_STEPS.length - 1) {
      fsStep += 1;
      applyFs();
    }
  });

  if (el.theme) {
    el.theme.addEventListener('click', function () {
      var i = THEME_CYCLE.indexOf(themeChoice);
      themeChoice = THEME_CYCLE[(i + 1) % THEME_CYCLE.length];
      saveTheme();
      applyTheme();
    });
  }

  if (el.digits) {
    el.digits.addEventListener('click', function () {
      digitsMode = digitsMode === 'latin' ? 'ar' : 'latin';
      saveDigits();
      applyDigits();
      renderDoor();
      renderPath();
    });
  }

  if (el.resume) {
    el.resume.addEventListener('click', function () {
      goTo(resumeIndex());
    });
  }

  window.addEventListener('hashchange', render);

  applyFs();
  render();

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
