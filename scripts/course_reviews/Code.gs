// Standalone Google Apps Script. Run setup once as the course owner.
// Deploy doGet as the owner. No public submission or moderation endpoint.
const COURSES = {
  'aerospace-instruments': 'Aerospace Instruments',
  'business-english': 'Business English for Aviation',
  'optimization': 'Optimization Techniques in Engineering',
  'advanced-optimization': 'Advanced Optimization Techniques'
};
const QUEUE = 'Değerlendirmeler';
const APPROVED = 'Onaylandı';
const PENDING = 'Bekliyor';

function setup() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('book');
  const book = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('Ders değerlendirmeleri · Özel');
  if (!id) {
    const sheet = book.getSheets()[0].setName(QUEUE);
    sheet.appendRow(['Durum', 'Ders', 'Yıldız', 'Yorum', 'Gönderim', 'Yanıt kimliği']);
    sheet.setFrozenRows(1);
    sheet.getRange('A1:F1').setBackground('#0b1528').setFontColor('#ffffff').setFontWeight('bold');
    [150, 280, 80, 460, 170].forEach((width, i) => sheet.setColumnWidth(i + 1, width));
    sheet.getRange('B:D').setWrap(true);
    sheet.hideColumns(6);
    book.setSpreadsheetTimeZone('Europe/Istanbul');
    props.setProperty('book', book.getId());
  }
  console.log('Özel onay tablosu — ' + book.getUrl());
  const triggers = ScriptApp.getProjectTriggers();
  for (const slug of Object.keys(COURSES)) {
    const key = 'form.' + slug;
    let formId = props.getProperty(key);
    if (!formId) {
      const form = FormApp.create(COURSES[slug] + ' · Course review', false);
      form.setDescription('Rate the whole course. One response per Google account. This form does not collect email addresses. Approved ratings and comments appear publicly without your name.')
        .setConfirmationMessage('Thank you. Your rating and comment will be visible only after instructor approval.')
        .setCollectEmail(false).setLimitOneResponsePerUser(true).setPublishingSummary(false)
        .setAllowResponseEdits(false).setShowLinkToRespondAgain(false);
      form.addRatingItem().setTitle('Your overall rating').setRatingScaleLevel(5)
        .setRatingIcon(FormApp.RatingIconType.STAR).setRequired(true);
      form.addParagraphTextItem().setTitle('Comment (optional)')
        .setHelpText('Do not include names or contact details. Maximum 500 characters.')
        .setValidation(FormApp.createParagraphTextValidation().requireTextLengthLessThanOrEqualTo(500).build());
      formId = form.getId();
      props.setProperty(key, formId);
    }
    const form = FormApp.openById(formId);
    if (form.collectsEmail() || !form.hasLimitOneResponsePerUser() || form.isPublishingSummary()) {
      throw new Error('Form gizlilik ayarlarını kontrol edin — ' + slug);
    }
    if (!triggers.some(t => t.getHandlerFunction() === 'receiveReview' && t.getTriggerSourceId() === formId)) {
      ScriptApp.newTrigger('receiveReview').forForm(form).onFormSubmit().create();
    }
    if (!form.isPublished()) form.setPublished(true);
    const rating = form.getItems()[0].asRatingItem();
    const links = [1, 2, 3, 4, 5].map(n => form.createResponse()
      .withItemResponse(rating.createResponse(n)).toPrefilledUrl());
    props.setProperty('links.' + slug, JSON.stringify(links));
    console.log(COURSES[slug] + ' — ' + form.getEditUrl());
  }
}

function receiveReview(event) {
  const props = PropertiesService.getScriptProperties().getProperties();
  const slug = Object.keys(COURSES).find(key => props['form.' + key] === event.source.getId());
  if (!slug) throw new Error('Bilinmeyen form');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = SpreadsheetApp.openById(props.book).getSheetByName(QUEUE);
    const id = event.response.getId();
    if (!id || sheet.getRange('F:F').createTextFinder(id).matchEntireCell(true).matchCase(true).findNext()) return;
    const answers = event.response.getItemResponses();
    const score = Number(answers[0].getResponse());
    const comment = answers[1] ? String(answers[1].getResponse()).trim() : '';
    if (!Number.isInteger(score) || score < 1 || score > 5 || comment.length > 500) {
      throw new Error('Geçersiz değerlendirme');
    }
    const row = sheet.getLastRow() + 1;
    // Store user text as literal text even when it starts with a formula.
    sheet.getRange(row, 1, 1, 6).setValues([[PENDING, COURSES[slug], score, '',
      event.response.getTimestamp(), id]]);
    if (comment) sheet.getRange(row, 4).setRichTextValue(SpreadsheetApp.newRichTextValue().setText(comment).build());
    sheet.getRange(row, 1).setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList([PENDING, APPROVED, 'Reddedildi'], true).setAllowInvalid(false).build());
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

// Only this projection can leave the private sheet. No timestamps, IDs or pending counts.
function approvedReviews_(rows, slug) {
  const seen = new Set();
  const reviews = [];
  for (const [status, title, rating, comment, , id] of rows) {
    if (status !== APPROVED || title !== COURSES[slug] || !id || seen.has(id)) continue;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || typeof comment !== 'string') continue;
    seen.add(id);
    reviews.push({ rating, comment });
  }
  return reviews.reverse();
}

function doGet(e) {
  const slug = e.parameter.course;
  let result = { error: 'Unavailable' };
  if (Object.prototype.hasOwnProperty.call(COURSES, slug)) {
    try {
      const props = PropertiesService.getScriptProperties();
      const links = JSON.parse(props.getProperty('links.' + slug));
      const sheet = SpreadsheetApp.openById(props.getProperty('book')).getSheetByName(QUEUE);
      const rows = sheet.getDataRange().getValues().slice(1);
      result = { course: slug, links, reviews: approvedReviews_(rows, slug) };
    } catch (error) {
      console.error('Review service unavailable');
    }
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
