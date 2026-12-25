// node --test scripts/course_reviews/test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/Code.gs', 'utf8');
const title = 'Business English for Aviation';
const slug = 'business-english';
const rows = [
    ['Durum', 'Ders', 'Yıldız', 'Yorum', 'Gönderim', 'Yanıt kimliği'],
    ['Bekliyor', title, 1, 'pending', 'private time', 'student1'],
    ['Reddedildi', title, 2, 'rejected', 'private time', 'student2'],
    ['Onaylandı', title, 5, '', 'private time', 'student3'],
    ['Onaylandı', title, 3, 'Approved', 'private time', 'student4'],
    ['Onaylandı', title, 3, 'duplicate', 'private time', 'student4'],
    ['Onaylandı', 'Aerospace Instruments', 4, 'different course', '', 'student5'],
    ['Onaylandı', title, 9, 'invalid', '', 'student6'],
    ['', title, 4, 'missing status', '', 'student7']
];
const props = {book: 'private', ['links.' + slug]: '[1,2,3,4,5]'};
const context = vm.createContext({
    PropertiesService: {getScriptProperties: () => ({getProperty: key => props[key]})},
    SpreadsheetApp: {openById: () => ({getSheetByName: () => ({
        getDataRange: () => ({getValues: () => rows})
    })})},
    ContentService: {MimeType: {JSON: 'json'}, createTextOutput: text => ({
        setMimeType: () => JSON.parse(text)
    })}
});
vm.runInContext(source, context);
function read(course) {
    return context.doGet({parameter: {course, status: 'Onaylandı', admin: 'true'}});
}
test('only approved public fields, rating-only allowed, duplicate IDs excluded', () => {
    assert.deepEqual(read(slug), {course: slug, links: [1,2,3,4,5],
        reviews: [{rating: 3, comment: 'Approved'}, {rating: 5, comment: ''}]});
});
test('approval and withdrawal take effect on the next read', () => {
    rows[1][0] = 'Onaylandı';
    assert.equal(read(slug).reviews.length, 3);
    rows[1][0] = 'Reddedildi';
    assert.equal(read(slug).reviews.length, 2);
});
test('no access through unknown or missing courses', () => {
    for (const key of ['invalid', '__proto__', 'constructor', undefined]) {
        assert.deepEqual(read(key), {error: 'Unavailable'});
    }
});
test('the submission handler queues a literal comment once and ignores client moderation data', () => {
    const queue = [];
    let locked = false;
    const sheet = {
        getLastRow: () => queue.length,
        getRange: (row, column) => ({
            createTextFinder: id => ({
                matchEntireCell() { return this; }, matchCase() { return this; },
                findNext: () => queue.some(r => r[5] === id)
            }),
            setValues: ([values]) => queue.push(values),
            setRichTextValue: value => { queue[row - 1][column - 1] = value; },
            setDataValidation: () => {}
        })
    };
    const backend = vm.createContext({
        PropertiesService: {getScriptProperties: () => ({
            getProperties: () => ({['form.' + slug]: 'form-id'})
        })},
        LockService: {getScriptLock: () => ({
            waitLock: () => { locked = true; }, releaseLock: () => { locked = false; }
        })},
        SpreadsheetApp: {
            openById: () => ({getSheetByName: () => sheet}),
            newRichTextValue: () => ({setText: value => ({build: () => value})}),
            newDataValidation: () => ({
                requireValueInList() { return this; }, setAllowInvalid() { return this; }, build() {}
            }), flush() {}
        }
    });
    vm.runInContext(source, backend);
    const request = {
        source: {getId: () => 'form-id'}, status: 'Onaylandı', course: 'optimization',
        response: {getId: () => 'one', getTimestamp: () => 'time',
            getItemResponses: () => [{getResponse: () => 4}, {getResponse: () => '=1+2'}]}
    };
    backend.receiveReview(request);
    backend.receiveReview(request);
    assert.equal(locked, false);
    assert.deepEqual(JSON.parse(JSON.stringify(queue)), [['Bekliyor', title, 4, '=1+2', 'time', 'one']]);
    assert.equal(backend.approvedReviews_(queue, slug).length, 0);
    assert.throws(() => backend.receiveReview({...request, source: {getId: () => 'another'}}));
});
