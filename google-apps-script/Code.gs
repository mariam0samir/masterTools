/**
 * MASTER TOOLS — استقبال الطلبات والرسايل من الموقع
 * بيعمل حاجتين مع كل طلب أو رسالة:
 *   1) بيبعت إيميل لصاحب الحساب (من Gmail بتاعك لنفسك)
 *   2) بيسجّل سطر في الشيت: صفحة «الطلبات» وصفحة «الرسائل»
 * مجاني من جوجل. الحد اليومي لحساب Gmail العادي حوالي 100 إيميل في اليوم.
 */

// الإيميل اللي الطلبات بتوصله — سيبيه فاضي عشان يبعت لصاحب الحساب نفسه
var TO_EMAIL = ''

function doPost(e) {
  var lock = LockService.getScriptLock()
  lock.tryLock(10000)
  try {
    var data = JSON.parse(e.postData.contents || '{}')
    var fields = data.fields || {}
    if (typeof fields !== 'object' || !Object.keys(fields).length) return json({ ok: false, error: 'empty' })
    if (Object.keys(fields).length > 30) return json({ ok: false, error: 'too many fields' })

    var isOrder = data.type === 'order'
    saveRow(isOrder ? 'الطلبات' : 'الرسائل', fields)

    var to = TO_EMAIL || Session.getEffectiveUser().getEmail()
    var subject = String(data.subject || (isOrder ? 'طلب جديد من الموقع' : 'رسالة جديدة من الموقع')).slice(0, 200)
    var opts = { to: to, subject: subject, htmlBody: table(fields, isOrder), name: 'MASTER TOOLS Website' }
    if (data.replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.replyTo)) opts.replyTo = data.replyTo
    MailApp.sendEmail(opts)
    return json({ ok: true })
  } catch (err) {
    return json({ ok: false, error: String(err) })
  } finally {
    lock.releaseLock()
  }
}

// لو فتحتي اللينك في المتصفح يقولك إنه شغال
function doGet() { return json({ ok: true, service: 'MASTER TOOLS forms' }) }

function saveRow(name, fields) {
  var ss = SpreadsheetApp.getActiveSpreadsheet()
  var sh = ss.getSheetByName(name) || ss.insertSheet(name)
  var keys = Object.keys(fields)
  var head = sh.getLastRow() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : []
  if (!head.length) { head = ['التاريخ']; sh.setRightToLeft(true) }
  keys.forEach(function (k) { if (head.indexOf(k) === -1) head.push(k) })
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold')
  sh.setFrozenRows(1)
  var row = head.map(function (h) { return h === 'التاريخ' ? new Date() : (fields[h] == null ? '' : String(fields[h])) })
  sh.appendRow(row)
}

function table(fields, isOrder) {
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>') }
  var rows = Object.keys(fields).map(function (k) {
    return '<tr><th style="text-align:right;padding:8px 12px;background:#f3f4f6;border:1px solid #e5e7eb;white-space:nowrap">' + esc(k) +
      '</th><td style="padding:8px 12px;border:1px solid #e5e7eb">' + esc(fields[k]) + '</td></tr>'
  }).join('')
  return '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:14px;color:#111827">' +
    '<h2 style="margin:0 0 12px;color:#f42c37">' + (isOrder ? 'طلب جديد من الموقع' : 'رسالة جديدة من الموقع') + '</h2>' +
    '<table style="border-collapse:collapse;min-width:320px">' + rows + '</table></div>'
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON) }

// شغّلي الدالة دي مرة واحدة من جوه المحرر عشان جوجل يطلب منك الصلاحيات
function testSetup() {
  saveRow('الرسائل', { 'الاسم': 'تجربة', 'الرسالة': 'لو شايفة السطر ده يبقى الشيت شغال' })
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'تجربة MASTER TOOLS', 'لو وصلك الإيميل ده يبقى كله تمام ✅')
}
