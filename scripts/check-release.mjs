// Stops a store build that repeats a mistake we already paid for.
//   node scripts/check-release.mjs                 before building
//   node scripts/check-release.mjs <file.aab|apk>  after building: what is really inside the file
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const URL_OK = 'https://card.deilar.com'
const bad = []
const app = JSON.parse(readFileSync('app.json', 'utf8')).expo
const png = (f) => { const b = readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: [4, 6].includes(b[25]) } }

const file = process.argv[2]
if (!file && process.env.ALLOW_HTTP) bad.push('ALLOW_HTTP متعرّف في الترمنال')
if (!file) {
  for (const f of ['assets/icon.png', 'assets/adaptive-icon.png']) {
    const i = png(f)
    if (i.w !== 1024 || i.h !== 1024) bad.push(`${f} لازم 1024×1024`)
    if (i.alpha) bad.push(`${f} فيه شفافية (Apple بترفضها)`)
  }
  const env = readFileSync('.env.production', 'utf8')
  if (!env.includes(`EXPO_PUBLIC_API_BASE_URL=${URL_OK}`)) bad.push('.env.production مش بيشاور على السيرفر الحقيقي')
  const shell = process.env.EXPO_PUBLIC_API_BASE_URL
  if (shell && !shell.startsWith('https://')) bad.push(`متغير EXPO_PUBLIC_API_BASE_URL في الترمنال = ${shell} وهيغلب .env.production`)
  if (existsSync('.env.local') || existsSync('.env.production.local')) bad.push('فيه ملف .env…local بيغلب .env.production')
  const last = JSON.parse(readFileSync('store/uploaded.json', 'utf8')).androidVersionCode
  if (app.android.versionCode <= last) bad.push(`versionCode ${app.android.versionCode} اترفع قبل كده (آخر واحد ${last}): زوّده في app.json`)
  for (const l of ['ar', 'en']) {
    const n = [...readFileSync(`store/release-notes-${l}.txt`, 'utf8').trim()].length
    if (!n || n > 450) bad.push(`store/release-notes-${l}.txt = ${n} حرف (المطلوب 1–450)`)
  }
} else {
  const dir = 'android/app/build/intermediates/merged_manifests/release'
  const manifest = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('AndroidManifest.xml')).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).join('')
  if (!manifest) bad.push('مش لاقي AndroidManifest بتاع البناء')
  if (/usesCleartextTraffic="true"/.test(manifest)) bad.push('http غير المشفر متفعّل في النسخة (ALLOW_HTTP)')
  if (/uses-permission[^>]*android\.permission\.(CAMERA|RECORD_AUDIO|READ_CONTACTS|ACCESS_FINE_LOCATION|SYSTEM_ALERT_WINDOW)"/.test(manifest)) bad.push('فيه إذن حساس في النسخة التطبيق مش محتاجه')
  const sh = (c, a) => execFileSync(c, a, { maxBuffer: 1 << 28 }).toString('latin1')
  const entry = file.endsWith('.aab') ? 'base/assets/index.android.bundle' : 'assets/index.android.bundle'
  const js = sh('unzip', ['-p', file, entry])
  if (!js.includes(URL_OK)) bad.push(`النسخة مش فيها ${URL_OK} (bundle قديم أو env غلط)`)
  if (file.endsWith('.aab')) {
    const cert = sh('keytool', ['-printcert', '-jarfile', file])
    if (/Android Debug/i.test(cert)) bad.push('النسخة موقّعة بمفتاح debug: المتجر هيرفضها (راجع ~/.gradle/gradle.properties)')
  }
}
if (bad.length) { console.error('✗ ' + bad.join('\n✗ ')); process.exit(1) }
console.log('✓ check:release تمام')
