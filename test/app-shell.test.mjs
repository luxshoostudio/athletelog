import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { seedUsualBreakfast } from '../lib/usual-breakfast.mjs'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8')
const manifest = readFileSync(new URL('../manifest.json', import.meta.url), 'utf8')
const boot = readFileSync(new URL('../lib/next-sync-boot.js', import.meta.url), 'utf8')

test('the header goal labels are rendered from GOALS and the Food tab has no glance card', () => {
  assert.match(html, /const GOALS = \{ protein: 140, fat: 70, carbs: 220, fiber: 30 \}/)
  assert.match(html, /id="header-protein-goal"/)
  assert.match(html, /id="header-fiber-goal"/)
  assert.match(html, /proteinGoal\.textContent = ` \/ \$\{GOALS\.protein\} g`/)
  assert.match(html, /fiberGoal\.textContent = ` \/ \$\{GOALS\.fiber\} g`/)
  assert.doesNotMatch(html, /\/ 140 g/)
  assert.doesNotMatch(html, /\/ 30 g/)
  assert.doesNotMatch(html, /id="today-plan-card"/)
  assert.doesNotMatch(html, /Today at a glance/)
  assert.doesNotMatch(html, /id="plan-panel"/)
  assert.doesNotMatch(html, /id="plan-days"/)
  assert.doesNotMatch(html, /data-tab="plan"/)
  assert.match(html, /data-tab="food"/)
  assert.match(html, /data-tab="gym"/)
  assert.match(html, /data-tab="log"/)
  assert.match(html, /data-tab="period"/)
  assert.match(html, /function readWeekPlan/)
  assert.match(html, /Lifeway Strawberry Kefir \(1 cup\)/)
  assert.match(html, /Today's workout/)
  assert.doesNotMatch(html, /Today's [Pp]lan/)
  assert.match(html, /getDate\(\) - 29/)
  assert.match(html, /function targetsFromPlan/)
  assert.match(html, /const fromPlan = targetsFromPlan\(plan\)/)
  assert.match(html, /function applySyncedGoals/)
  assert.doesNotMatch(html, /function preloadTodayWorkout/)
  assert.doesNotMatch(html, /id="session-select"/)
  assert.doesNotMatch(html, /id="session-suggestions"/)
  assert.doesNotMatch(html, /TODAY'S WORKOUT PLAN/)
  assert.doesNotMatch(html, /gym-num-input:focus,\s*\.modal-input:focus,\s*\.voice-icon-btn \{ width:44px/)
  assert.match(html, /alog_favourites/)
  assert.match(html, /nutritionTargets\.calories \(1300\) is not used/)
  assert.match(html, /header-date'\)\.textContent = d\.toLocaleDateString\('en-GB'/)
})

test('startup does not wait on the module, and Usual Breakfast is a star favourite', () => {
  assert.doesNotMatch(html, /if \(!window\.AthleteLogPlan \|\| !window\.AthleteLogBreakfast\) return/)
  assert.match(html, /function startApp\(\) \{\s*if \(!window\.__alogAppStarted\) \{\s*window\.__alogAppStarted = true;\s*init\(\);/)
  assert.match(html, /ensureFavourites\(\)/)
  assert.match(html, /alog_week_plan/)
  assert.match(html, /id="home-quick-select"/)
  assert.match(html, /function addFavouriteFood\(fav, fromHome\)/)
  assert.match(html, /favouriteByName\(chip\)/)
  assert.doesNotMatch(html, /id="breakfast-modal"/)
  assert.doesNotMatch(html, /id="add-usual-breakfast"/)
  assert.doesNotMatch(html, /id="edit-usual-breakfast"/)
  assert.doesNotMatch(html, /Edit usual breakfast/)
  const fallback = html.match(/const USUAL_BREAKFAST_FALLBACK = (\{[\s\S]*?\n\});/)
  assert.ok(fallback, 'page keeps a breakfast seed for installs whose module has not loaded')
  assert.deepEqual(Function(`return (${fallback[1]})`)(), seedUsualBreakfast())
  assert.match(sw, /usual-breakfast\.mjs/)
  assert.match(sw, /athletelog-v49/)
  assert.match(sw, /food-inbox\\.json/)
  assert.match(sw, /\.\/workout-bank\.js/)
  assert.match(sw, /network for lib scripts/)
  assert.match(html, /apple-touch-icon" href="icon-1024\.png"/)
  assert.match(manifest, /"src": "icon-1024\.png"/)
  assert.match(sw, /'\.\/icon-1024\.png'/)
  assert.match(html, /icon-1024\.png/)
  assert.match(html, /const BACKUP_EXTRA_KEYS = \['alog_favourites', 'alog_usual_breakfast', 'alog_cycles'\]/)
  assert.doesNotMatch(html, /generateIcons/)
  assert.doesNotMatch(html, /athletelog-v38/)
  assert.match(boot, /window\.AthleteLogPlan = WeekPlan/)
  assert.match(boot, /AthleteLogFoodInbox/)
  assert.match(boot, /alog_week_plan|PLAN_STORAGE_KEY/)
  assert.doesNotMatch(boot, /plan-panel/)
  assert.match(boot, /renderHeader/)
  assert.match(html, /function isOldUsualBreakfast/)
  assert.match(html, /!isOldUsualBreakfast\(breakfastCurrent\)/)
})

test('cycle tracking lives on its own Period tab, not on the Food page', () => {
  const foodPanelAt = html.indexOf('id="food-panel"')
  const gymPanelAt = html.indexOf('id="gym-panel"')
  const periodPanelAt = html.indexOf('id="period-panel"')
  const cycleAt = html.indexOf('id="cycle-card"')
  const navAt = html.indexOf('id="tabs"')
  assert.ok(foodPanelAt > 0 && gymPanelAt > foodPanelAt, 'food panel comes first')
  assert.ok(periodPanelAt > gymPanelAt, 'period panel exists after the other panels')
  assert.ok(cycleAt > periodPanelAt, 'cycle card is inside the period panel')
  assert.ok(cycleAt < navAt, 'cycle card is before the tab bar')
  assert.match(html, /if \(tab === 'period'\)/)
  assert.match(html, /cycleTabOpened/)
  assert.doesNotMatch(html, /id="period-btn"/)
  assert.doesNotMatch(html, /periodHeaderButton/)
})

test('workout bank shows a clickable source for the selected action', () => {
  assert.match(html, /id="workout-source-meta"/)
  assert.match(html, /id="workout-source-link"/)
  assert.match(html, /sourceMeta\.classList\.toggle\('hidden', !item\.source\)/)
})

test('retired log and coaching screens leave food tools and week planning available', () => {
  for (const id of ['recipe-overlay', 'plan-overlay', 'freq-modal', 'gym-ai-modal', 'ai-overlay', 'life-coach-summary']) {
    assert.ok(!html.includes(`id="${id}"`), `retired screen: ${id}`)
  }
  for (const action of ['triggerPhoto', 'openBarcodeScanner', 'toggleFoodVoice']) {
    assert.ok(html.includes(`onclick="${action}()"`), `available food tool: ${action}`)
  }
  assert.match(html, /function readWeekPlan/)
  assert.doesNotMatch(html, /localStorage\.removeItem\(['"]alog_recipes/)
})

test('the page replaces a stored Usual Breakfast that still matches the previous (609 kcal) seed', () => {
  const start = html.indexOf('const USUAL_BREAKFAST_FALLBACK')
  const end = html.indexOf('function saveFavourites')
  const sumStart = html.indexOf('function sumMacros(food)')
  const sumEnd = html.indexOf('function renderHeader()')
  assert.ok(start > 0 && end > start && sumStart > end && sumEnd > sumStart)
  const page = new Function('window', `${html.slice(start, end)}\n${html.slice(sumStart, sumEnd)}\nreturn pinPageFavourites;`)
  const pinPageFavourites = page({ AthleteLogBreakfast: null })
  const old = {
    name: 'Usual Breakfast',
    p: 30.9, kcal: 609, fat: 20, carbs: 87.4, fiber: 20.9,
    components: [
      { name: 'Kodiak Protein oats', amount: '1/2 cup (50 g)', p: 10, kcal: 190, fat: 3, carbs: 31, fiber: 4 },
      { name: 'Chia seeds', amount: '2 tbsp (24 g)', p: 5, kcal: 120, fat: 8, carbs: 8, fiber: 8 },
      { name: "Trader Joe's yogurt", amount: '3/4 cup (170 g)', p: 14, kcal: 190, fat: 8, carbs: 22, fiber: 0 },
      { name: 'Blueberries', amount: '100 g', p: 0.7, kcal: 57, fat: 0.3, carbs: 14.5, fiber: 2.4 },
      { name: 'Raspberries', amount: '100 g', p: 1.2, kcal: 52, fat: 0.7, carbs: 11.9, fiber: 6.5 },
    ],
  }
  const tuna = { name: 'Tuna', p: 20, kcal: 100 }
  const migrated = pinPageFavourites([old, tuna])
  assert.equal(migrated[0].kcal, 470)
  assert.equal(migrated[0].fiber, 17.7)
  assert.equal(migrated[0].components.find(item => item.name === 'Chia seeds').p, 1.3)
  assert.equal(migrated[1].name, 'Lifeway Strawberry Kefir (1 cup)')
  assert.equal(migrated[2].name, 'Green Drink')
  assert.equal(migrated[2].kcal, 111)
  assert.equal(migrated[2].p, 3.9)
  assert.equal(migrated[3], tuna)
  assert.equal(old.components.find(item => item.name === 'Chia seeds').amount, '2 tbsp (24 g)')

  const edited = {
    ...old,
    components: old.components.map(item => item.name === 'Blueberries' ? { ...item, amount: '90 g' } : item),
  }
  const kept = pinPageFavourites([edited, tuna])
  assert.equal(kept[0], edited)
  assert.equal(kept[2].name, 'Green Drink')
  assert.equal(kept[3], tuna)
})
