import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const source = name => {
  const match = html.match(new RegExp(`function ${name}\\([^]*?\\n}`))
  assert.ok(match, `${name} is present`)
  return match[0]
}
const list = name => html.match(new RegExp(`const ${name} = \\[\\n[^]*?\\n\\];`))[0]
const classifiers = [list('RUN_EXERCISES_LIST'), list('HOLD_EXERCISES_LIST'),
  source('isRunExercise'), source('isStairExercise'), source('isHoldExercise')]
const names = ['step master', 'stepmaster', 'stairmaster', 'stair master', 'stair climber', '爬楼机', 'Stair-Stepper', 'stepmill']

function form(name) {
  const ids = ['gym-ex-name', 'gym-sets', 'gym-reps', 'gym-weight', 'gym-distance', 'gym-run-time', 'gym-pace',
    'gym-detail-name', 'gym-detail-sets', 'gym-detail-reps', 'gym-detail-weight']
  const elements = Object.fromEntries(ids.map(id => [id, { value:'', style:{ display:'' }, placeholder:'', dataset:{} }]))
  elements['gym-ex-name'].value = name
  elements['gym-detail-name'].value = name
  const document = { getElementById: id => elements[id] }
  const funcs = new Function('document', 'state', [
    ...classifiers,
    source('updateGymInputMode'), source('updateGymDetailInputMode'),
    'return { updateGymInputMode, updateGymDetailInputMode, isStairExercise }',
  ].join('\n'))(document, { gym:{ session:'' } })
  // These constants are in the page outside the extracted functions.
  return { elements, funcs }
}

test('stair name variants show duration and steps/min in both entry forms', () => {
  for (const name of names) {
    const { elements: e, funcs } = form(name)
    assert.equal(funcs.isStairExercise(name), true, name)
    funcs.updateGymInputMode()
    assert.equal(e['gym-sets'].style.display, 'none', name)
    assert.equal(e['gym-reps'].style.display, 'none', name)
    assert.equal(e['gym-weight'].style.display, 'none', name)
    assert.equal(e['gym-distance'].style.display, 'none', name)
    assert.equal(e['gym-run-time'].style.display, '', name)
    assert.equal(e['gym-pace'].style.display, '', name)
    assert.equal(e['gym-pace'].placeholder, 'Steps/min', name)
    funcs.updateGymDetailInputMode()
    assert.equal(e['gym-detail-sets'].style.display, 'none', name)
    assert.equal(e['gym-detail-reps'].placeholder, 'Duration (min)', name)
    assert.equal(e['gym-detail-weight'].style.display, '', name)
    assert.equal(e['gym-detail-weight'].placeholder, 'Steps/min', name)
  }
})

test('Back Squat stays on strength fields and running keeps miles and pace', () => {
  for (const [name, run] of [['Back Squat', false], ['Running', true]]) {
    const { elements: e, funcs } = form(name)
    funcs.updateGymInputMode()
    funcs.updateGymDetailInputMode()
    assert.equal(e['gym-sets'].style.display, run ? 'none' : '')
    assert.equal(e['gym-reps'].style.display, run ? 'none' : '')
    assert.equal(e['gym-weight'].style.display, run ? 'none' : '')
    assert.equal(e['gym-distance'].style.display, run ? '' : 'none')
    assert.equal(e['gym-run-time'].style.display, run ? '' : 'none')
    assert.equal(e['gym-pace'].placeholder, 'Pace /mile')
    assert.equal(e['gym-detail-sets'].style.display, run ? 'none' : '')
    assert.equal(e['gym-detail-weight'].style.display, '')
    assert.equal(e['gym-detail-weight'].placeholder, run ? 'Pace /mile' : 'lbs')
  }
})

test('old strength-shaped stair records remain editable; new stair records use cardio fields', () => {
  const render = new Function('e', [...classifiers, source('isStairCardioRecord'),
    'function escHtml(value) { return String(value); }',
    'function calcPacePerMile() { return ""; }',
    source('exerciseRowHTML'),
    'return exerciseRowHTML(e, "")'].join('\n'))
  const old = render({ id:'old', name:'step master', sets:'3', reps:'12', weight:'50' })
  assert.match(old, /value="3" placeholder="Sets"/)
  assert.match(old, /value="12" placeholder="Reps"/)
  assert.match(old, /value="50" placeholder="lbs"/)
  const newer = render({ id:'new', name:'step master', stair:true, runTime:'20', pace:'85' })
  assert.match(newer, /value="20" placeholder="Duration \(min\)"/)
  assert.match(newer, /value="85" placeholder="Steps\/min"/)
  assert.doesNotMatch(newer, /placeholder="Sets"/)
})

test('stair pace and duration survive gym markdown export and import', () => {
  const roundTrip = new Function('record', [...classifiers, source('isStairCardioRecord'),
    'const GYM_SEPARATORS = /\\s*[-–—|×✕*·]\\s*/;',
    'const GYM_MEASURE_RE = /(\\d+(?:\\.\\d+)?\\s*(?:sets?|reps?|lbs?|kgs?|secs?|seconds?|mins?|minutes?|rounds?|e\\b)|\\bbw\\b|\\bbodyweight\\b)/i;',
    'function stripInlineMarkup(value) { return value; }',
    'function uid() { return "imported"; }',
    'function toLbs(value) { return value; }',
    source('readExerciseMeasurements'), source('classifyExercise'),
    source('parseExerciseLine'), source('formatExerciseLine'),
    'return parseExerciseLine(formatExerciseLine(record));',
  ].join('\n'))
  const stair = roundTrip({ name:'step master', completed:true, stair:true, runTime:'20', pace:'85', edited:true })
  assert.equal(stair.runTime, '20')
  assert.equal(stair.pace, '85')
  assert.equal(stair.stair, true)
  const old = roundTrip({ name:'step master', completed:true, sets:'3', reps:'12', weight:'50', edited:true })
  assert.equal(old.sets, '3')
  assert.equal(old.reps, '12')
  assert.equal(old.weight, '50')
  assert.equal(old.stair, undefined)
})
