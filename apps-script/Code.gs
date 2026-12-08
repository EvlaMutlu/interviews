/** @OnlyCurrentDoc */
/**
 * İşveren Görüşme Günleri — Google Apps Script arka ucu
 * Kurulum: README.md dosyasındaki "Google Sheets bağlantısı" adımlarını izleyin.
 * Bu dosyanın tamamını Apps Script editöründeki Code.gs içine yapıştırın.
 */

var SHEET_NAMES = { rooms: 'Odalar', employers: 'Isverenler', program: 'Program', bookings: 'Randevular', settings: 'Ayarlar' };

function doGet(e) { return run_({ action: 'public' }); }
function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, error: 'Geçersiz istek' }); }
  return run_(req);
}

var READ_ONLY = { 'public': 1, 'my': 1, 'employer': 1, 'admin': 1 };

function run_(req) {
  try {
    if (READ_ONLY[req.action]) return json_(handle(getDb_(), req));
    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      var db = getDb_();
      var before = {}; Object.keys(TABLES).forEach(function (k) { before[k] = JSON.stringify(db[k]); });
      var out = handle(db, req);
      if (out.changed) {
        var changed = Object.keys(TABLES).filter(function (k) { return JSON.stringify(db[k]) !== before[k]; });
        saveDb_(db, changed);
        putCache_(db);
      }
      delete out.changed;
      return json_(out);
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

/* ---- Önbellek: tablo her istekte baştan okunmaz ---- */
var CACHE_KEY = 'igg_db', CACHE_SECS = 21600, CHUNK = 90000;
function getDb_() {
  var c = CacheService.getScriptCache();
  try {
    var n = c.get(CACHE_KEY + '_n');
    if (n) {
      var keys = []; for (var i = 0; i < +n; i++) keys.push(CACHE_KEY + '_' + i);
      var parts = c.getAll(keys), str = '';
      for (var j = 0; j < keys.length; j++) { if (parts[keys[j]] == null) { str = null; break; } str += parts[keys[j]]; }
      if (str) return JSON.parse(str);
    }
  } catch (e) {}
  var db = loadDb_();
  putCache_(db);
  return db;
}
function putCache_(db) {
  try {
    var c = CacheService.getScriptCache(), str = JSON.stringify(db), obj = {}, n = 0;
    for (var i = 0; i < str.length; i += CHUNK) obj[CACHE_KEY + '_' + (n++)] = str.slice(i, i + CHUNK);
    obj[CACHE_KEY + '_n'] = String(n);
    c.putAll(obj, CACHE_SECS);
  } catch (e) { clearCache_(); }
}
function clearCache_() { try { CacheService.getScriptCache().remove(CACHE_KEY + '_n'); } catch (e) {} }
/* Tabloda elle değişiklik yapılınca önbellek silinir, site yeni veriyi okur. */
function onEdit(e) { clearCache_(); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_(key) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAMES[key]);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAMES[key]);
    sh.getRange(1, 1, 1, TABLES[key].length).setValues([TABLES[key]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:Z').setNumberFormat('@');
  }
  return sh;
}

function cell_(v) {
  if (v instanceof Date) {
    var tz = Session.getScriptTimeZone();
    if (v.getFullYear() < 1901) return Utilities.formatDate(v, tz, 'HH:mm');
    return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  }
  return v === null || v === undefined ? '' : String(v);
}

function loadDb_() {
  var db = {};
  Object.keys(TABLES).forEach(function (key) {
    var cols = TABLES[key];
    var sh = sheet_(key);
    var last = sh.getLastRow(), width = Math.max(sh.getLastColumn(), 1);
    var head = sh.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h).trim(); });
    var rows = last > 1 ? sh.getRange(2, 1, last - 1, width).getValues() : [];
    db[key] = rows.filter(function (r) { return r.join('') !== ''; }).map(function (r) {
      var o = {}; cols.forEach(function (c) { var i = head.indexOf(c); o[c] = i >= 0 ? cell_(r[i]) : ''; }); return o;
    });
  });
  return db;
}

function saveDb_(db, only) {
  (only || Object.keys(TABLES)).forEach(function (key) {
    var cols = TABLES[key];
    var sh = sheet_(key);
    var last = sh.getLastRow(), width = Math.max(sh.getLastColumn(), cols.length);
    if (last > 1) sh.getRange(2, 1, last - 1, width).clearContent();
    var head = sh.getRange(1, 1, 1, width).getValues()[0].map(String);
    if (head.slice(0, cols.length).join('|') !== cols.join('|') || head.slice(cols.length).join('') !== '') {
      sh.getRange(1, 1, 1, width).clearContent();
      sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
    }
    if (db[key].length) {
      var values = db[key].map(function (o) { return cols.map(function (c) { return o[c] === undefined ? '' : String(o[c]); }); });
      var rng = sh.getRange(2, 1, values.length, cols.length);
      rng.setNumberFormat('@');
      rng.setValues(values);
    }
  });
}

/** İlk kurulumda bir kez çalıştırın: sayfaları oluşturur ve izinleri ister. */
function kurulum() {
  Object.keys(TABLES).forEach(sheet_);
  var db = loadDb_();
  if (!db.settings.length) { setSetting(db, 'adminPassword', 'admin123'); setSetting(db, 'title', 'İşveren Görüşme Günleri'); saveDb_(db); }
  clearCache_();
}


/* ===== ORTAK İŞ MANTIĞI (hem tarayıcıda demo modunda hem Google Apps Script'te çalışır) ===== */
var TABLES = {
  rooms:     ['id', 'name', 'note'],
  employers: ['id', 'name', 'company', 'code'],
  program:   ['id', 'date', 'roomId', 'employerId', 'start', 'end', 'cap'],
  bookings:  ['id', 'pid', 'slot', 'name', 'no', 'email', 'dept', 'createdAt'],
  settings:  ['key', 'value']
};

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function s(v) { return v === undefined || v === null ? '' : String(v).trim(); }
function toMin(t) { var p = s(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
function toHHMM(m) { var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm; }

function capOf(p) { var n = parseInt(p.cap, 10); return n > 0 ? n : 0; } /* 0 = sınırsız */
function queueOf(db, pid) { return db.bookings.filter(function (b) { return b.pid === pid; }); }

function setting(db, key, def) {
  for (var i = 0; i < db.settings.length; i++) if (db.settings[i].key === key) return s(db.settings[i].value);
  return def;
}
function setSetting(db, key, value) {
  for (var i = 0; i < db.settings.length; i++) if (db.settings[i].key === key) { db.settings[i].value = value; return; }
  db.settings.push({ key: key, value: value });
}
function findBy(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
function upsert(list, obj) {
  var cur = obj.id ? findBy(list, obj.id) : null;
  if (cur) { for (var k in obj) cur[k] = obj[k]; return cur; }
  obj.id = uid(); list.push(obj); return obj;
}
function removeWhere(list, fn) { for (var i = list.length - 1; i >= 0; i--) if (fn(list[i])) list.splice(i, 1); }

function publicView(db) {
  return {
    title: setting(db, 'title', 'İşveren Görüşme Günleri'),
    rooms: db.rooms,
    employers: db.employers.map(function (e) { return { id: e.id, name: e.name, company: e.company }; }),
    program: db.program,
    taken: db.bookings.map(function (b) { return { pid: b.pid, slot: b.slot }; })
  };
}

function handleInner(db, req) {
  var a = s(req.action);
  var adminPass = setting(db, 'adminPassword', 'admin123');
  var isAdmin = s(req.password) !== '' && s(req.password) === adminPass;
  function err(m) { return { ok: false, error: m }; }

  if (a === 'public') return { ok: true, data: publicView(db) };

  if (a === 'book') {
    var name = s(req.name), no = s(req.no), pid = s(req.pid);
    if (!name || !no) return err('Ad soyad ve öğrenci numarası zorunludur.');
    var p = findBy(db.program, pid);
    if (!p) return err('Görüşme bulunamadı.');
    var q = queueOf(db, pid);
    for (var i = 0; i < db.bookings.length; i++) {
      var b = db.bookings[i];
      if (b.no !== no) continue;
      var bp = findBy(db.program, b.pid);
      if (b.pid === pid || (bp && bp.employerId === p.employerId)) return err('Bu işverenle zaten bir görüşmeniz var.');
    }
    if (capOf(p) && q.length >= capOf(p)) return err('Bu görüşmenin kontenjanı doldu.');
    var last = 0; q.forEach(function (b) { var n = parseInt(b.slot, 10); if (n > last) last = n; });
    var nb = { id: uid(), pid: pid, slot: String(last + 1), name: name, no: no, email: '', dept: s(req.dept), createdAt: new Date().toISOString() };
    db.bookings.push(nb);
    return { ok: true, data: nb, changed: true };
  }

  if (a === 'my') {
    var no2 = s(req.no);
    if (!no2) return err('Öğrenci numarası gerekli.');
    return { ok: true, data: db.bookings.filter(function (b) { return b.no === no2; }) };
  }

  if (a === 'cancel') {
    var bk = findBy(db.bookings, s(req.id));
    if (!bk) return err('Randevu bulunamadı.');
    if (!isAdmin && bk.no !== s(req.no)) return err('Bu randevuyu iptal etme yetkiniz yok.');
    removeWhere(db.bookings, function (b) { return b.id === bk.id; });
    return { ok: true, changed: true };
  }

  if (a === 'employer') {
    var emp = findBy(db.employers, s(req.employerId));
    if (!emp) return err('İşveren bulunamadı.');
    if (!emp.code || s(req.code) !== s(emp.code)) return err('Giriş kodu hatalı.');
    var prog = db.program.filter(function (p) { return p.employerId === emp.id; });
    var pids = prog.map(function (p) { return p.id; });
    return { ok: true, data: {
      employer: { id: emp.id, name: emp.name, company: emp.company },
      program: prog, rooms: db.rooms,
      bookings: db.bookings.filter(function (b) { return pids.indexOf(b.pid) >= 0; })
    } };
  }

  /* ---- Admin işlemleri ---- */
  if (a.indexOf('admin') === 0 && !isAdmin) return err('Yönetici şifresi hatalı.');

  if (a === 'admin') return { ok: true, data: adminView(db) };

  if (a === 'adminSaveRoom') {
    if (!s(req.item.name)) return err('Oda adı gerekli.');
    upsert(db.rooms, { id: s(req.item.id), name: s(req.item.name), note: s(req.item.note) });
    return { ok: true, changed: true };
  }
  if (a === 'adminDeleteRoom') {
    var rid = s(req.id);
    if (db.program.some(function (p) { return p.roomId === rid; })) return err('Bu odaya atanmış program var. Önce programdan kaldırın.');
    removeWhere(db.rooms, function (r) { return r.id === rid; });
    return { ok: true, changed: true };
  }
  if (a === 'adminSaveEmployer') {
    if (!s(req.item.company) && !s(req.item.name)) return err('Firma veya kişi adı gerekli.');
    upsert(db.employers, { id: s(req.item.id), name: s(req.item.name), company: s(req.item.company), code: s(req.item.code) || Math.random().toString().slice(2, 8) });
    return { ok: true, changed: true };
  }
  if (a === 'adminDeleteEmployer') {
    var eid = s(req.id);
    if (db.program.some(function (p) { return p.employerId === eid; })) return err('Bu işverenin programı var. Önce programdan kaldırın.');
    removeWhere(db.employers, function (e) { return e.id === eid; });
    return { ok: true, changed: true };
  }
  if (a === 'adminSaveProgram') {
    var it = req.item;
    var row = { id: s(it.id), date: s(it.date), roomId: s(it.roomId), employerId: s(it.employerId), start: s(it.start), end: s(it.end), cap: s(it.cap) };
    if (!row.date || !row.roomId || !row.employerId || !row.start || !row.end) return err('Tüm alanları doldurun.');
    if (!findBy(db.rooms, row.roomId) || !findBy(db.employers, row.employerId)) return err('Oda veya işveren bulunamadı.');
    if (!(toMin(row.end) > toMin(row.start))) return err('Bitiş saati başlangıçtan sonra olmalı.');
    if (row.cap && !(parseInt(row.cap, 10) > 0)) return err('Kontenjan pozitif bir sayı olmalı (sınırsız için boş bırakın).');
    for (var j = 0; j < db.program.length; j++) {
      var q2 = db.program[j];
      if (q2.id !== row.id && q2.employerId === row.employerId && q2.date === row.date &&
          toMin(q2.start) < toMin(row.end) && toMin(row.start) < toMin(q2.end)) return err('Bu işveren o gün bu saatlerde başka bir odada.');
    }
    upsert(db.program, row);
    return { ok: true, changed: true };
  }
  if (a === 'adminDeleteProgram') {
    var pid2 = s(req.id);
    if (db.bookings.some(function (b) { return b.pid === pid2; }) && !req.force) return err('HAS_BOOKINGS');
    removeWhere(db.bookings, function (b) { return b.pid === pid2; });
    removeWhere(db.program, function (p) { return p.id === pid2; });
    return { ok: true, changed: true };
  }
  if (a === 'adminSettings') {
    if (s(req.title)) setSetting(db, 'title', s(req.title));
    if (s(req.newPassword)) setSetting(db, 'adminPassword', s(req.newPassword));
    return { ok: true, changed: true };
  }
  return err('Bilinmeyen işlem: ' + a);
}

function adminView(db) {
  return { title: setting(db, 'title', 'İşveren Görüşme Günleri'), rooms: db.rooms, employers: db.employers, program: db.program, bookings: db.bookings };
}
function myOf(db, no) { no = s(no); return no ? db.bookings.filter(function (b) { return b.no === no; }) : []; }

/* Her yanıtla birlikte güncel veriyi de döndürür; böylece tarayıcı ikinci bir istek göndermez. */
function handle(db, req) {
  var out = handleInner(db, req), a = s(req.action);
  if (!out.ok) return out;
  if (a === 'public') out.data.my = myOf(db, req.no);
  if (a === 'book' || a === 'cancel') { out.pub = publicView(db); out.my = myOf(db, req.no); }
  if (out.changed && (a.indexOf('admin') === 0 || a === 'cancel') && s(req.password) && s(req.password) === setting(db, 'adminPassword', 'admin123')) out.admin = adminView(db);
  return out;
}
