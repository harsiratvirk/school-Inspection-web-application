// Adds example inspections to DHIS2, so the analytics in the review step has
// earlier visits and other schools to compare with (requirement 5).
//
// The example data lives in DHIS2 and is read through the API like real data.
// Nothing is hard-coded in the app. Keep this script in the repository: the
// course instances can be reset, and then the data must be added again.
//
// How to run (from the school-inspection folder, Node 18 or newer):
//   node scripts/seedExampleInspections.mjs --url <instance> --user <name> --password <password>
//       shows what would be added, without changing anything
//   ... --write    adds the example inspections and learner numbers
//   ... --delete   removes everything this script has added
//
// Only the schools assigned to the School Inspection program are used.
// Each school gets three earlier visits. A school that already has
// inspections from before our own testing is left alone.
// The IDs of the example visits are saved in DHIS2 and printed, so they can
// always be told apart from real inspections.

// Same IDs as src/api/config.js and src/api/fields.js
const PROGRAM = 'UxK2o06ScIe'
const STAGE = 'eJiBjm9Rl7E'
const DISTRICT = 'RlPlK44dtoo'
const CLASSROOMS = 'ya5SyA5hej4'
const CLEAN_CLASSROOMS = 'XIgpDhDC4Ol'
const TOILETS = 'I13NTyLrHBm'
const TOILET_CONDITION = 'IVFiIObhvFO'
const ANTI_BULLYING = 'nKaKsAC77ZF'
// Yes/no questions with a condition: [yes/no, condition]
const FACILITIES = [
    ['I5QJq5pVF4N', 'SGbTS4E9ou3'], // clean water
    ['n9KwS4rY2HC', 'ie3bFiVatHT'], // handwashing
    ['StSl5ec9ROz', 'MH2eDd7qWxR'], // electricity
    ['Nvp4hIbXrzF', 'gzhjCMe7OyS'], // computer lab
    ['Y6DQqwTdhiZ', 'IAomDvMcUDr'], // library
    ['XThfmg6f2oC', 'JzZfwXtdL6G'], // playground
]

// Dates of the example visits, oldest first
const VISIT_DATES = ['2025-05-14', '2025-11-19', '2026-05-13']
// Inspections after this date are from our own testing and do not count
// as earlier history for a school
const OWN_TESTING_FROM = '2026-11-01'
// Where the script keeps its own notes in DHIS2: /api/dataStore/<namespace>/<key>
const LEARNERS_KEY = 'dataStore/school-inspection/exampleLearners'
const IDS_KEY = 'dataStore/school-inspection/exampleInspectionIds'

// ---------- Command line ----------
const args = process.argv.slice(2)
const getArg = (name, fallback) => {
    const index = args.indexOf(`--${name}`)
    return index === -1 ? fallback : args[index + 1]
}
const url = (getArg('url', process.env.DHIS2_URL) ?? '').replace(/\/$/, '')
const user = getArg('user', process.env.DHIS2_USER)
const password = getArg('password', process.env.DHIS2_PASSWORD)
const write = args.includes('--write')
const remove = args.includes('--delete')

if (!url || !user || !password) {
    console.error(
        'Missing --url, --user or --password. See the top of this file.'
    )
    process.exit(1)
}

// ---------- Talking to DHIS2 ----------
const api = async (path, options = {}) => {
    const response = await fetch(`${url}/api/${path}`, {
        ...options,
        headers: {
            Authorization: `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`,
            'Content-Type': 'application/json',
        },
    })
    const text = await response.text()
    let body
    try {
        body = JSON.parse(text)
    } catch {
        body = text
    }
    return { ok: response.ok, status: response.status, body }
}

const mustGet = async (path) => {
    const { ok, status, body } = await api(path)
    if (!ok) {
        console.error(`Could not read ${path} (HTTP ${status}).`)
        console.error(
            'Check the address, the user name and the password, and that you are on the right instance.'
        )
        process.exit(1)
    }
    return body
}

// The data store has no "create or update", so try to create first
const saveToDataStore = async (key, value) => {
    const body = JSON.stringify(value)
    const created = await api(key, { method: 'POST', body })
    return created.status === 409 ? api(key, { method: 'PUT', body }) : created
}

// ---------- Repeatable "random" numbers ----------
// The same school always gets the same numbers, so the script can be run
// again without making new, different data.
const hash = (text) => {
    let number = 0
    for (const character of text) {
        number = (number * 31 + character.charCodeAt(0)) >>> 0
    }
    return number
}
const makeRandom = (seed) => {
    let state = seed
    return () => {
        state = (state * 1664525 + 1013904223) >>> 0
        return state / 2 ** 32
    }
}
const between = (random, min, max) =>
    min + Math.floor(random() * (max - min + 1))

// A fixed ID per school and date. DHIS2 IDs are 11 letters or digits and
// start with a letter. Fixed IDs let us update or delete exactly our own data.
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const eventId = (schoolId, date) => {
    const random = makeRandom(hash(`example-${schoolId}-${date}`))
    let id = LETTERS[between(random, 0, LETTERS.length - 1)]
    const all = `${LETTERS}0123456789`
    while (id.length < 11) {
        id += all[between(random, 0, all.length - 1)]
    }
    return id
}

// ---------- Making the example visits ----------
// Three visits for one school. Conditions go from 0 (the school does not
// have it) to 4 (very good), and mostly get a little better over time.
const makeVisits = (school) => {
    const random = makeRandom(hash(school.id))
    const classrooms = between(random, 5, 12)
    const toilets = between(random, 4, 14)
    let cleanClassrooms = classrooms - between(random, 1, 3)
    let toiletCondition = between(random, 1, 3)
    let antiBullying = random() < 0.3
    let conditions = FACILITIES.map(() => between(random, 0, 3))

    return VISIT_DATES.map((date, index) => {
        if (index > 0) {
            // What changed since the visit before
            cleanClassrooms = Math.min(
                classrooms,
                cleanClassrooms + between(random, 0, 1)
            )
            toiletCondition = Math.min(
                4,
                toiletCondition + (random() < 0.3 ? 1 : 0)
            )
            antiBullying = antiBullying || random() < 0.3
            conditions = conditions.map((condition) => {
                const chance = random()
                if (condition === 0) {
                    return chance < 0.25 ? 2 : 0 // the school got the facility
                }
                if (chance < 0.35) {
                    return Math.min(4, condition + 1) // better
                }
                return chance > 0.9 ? Math.max(1, condition - 1) : condition
            })
        }

        const dataValues = [
            { dataElement: CLASSROOMS, value: String(classrooms) },
            { dataElement: CLEAN_CLASSROOMS, value: String(cleanClassrooms) },
            { dataElement: TOILETS, value: String(toilets) },
            { dataElement: TOILET_CONDITION, value: String(toiletCondition) },
            { dataElement: ANTI_BULLYING, value: String(antiBullying) },
        ]
        FACILITIES.forEach(([existsId, conditionId], facility) => {
            const condition = conditions[facility]
            dataValues.push({
                dataElement: existsId,
                value: String(condition > 0),
            })
            // The condition is only saved when the school has the facility,
            // the same way the inspection form does it
            if (condition > 0) {
                dataValues.push({
                    dataElement: conditionId,
                    value: String(condition),
                })
            }
        })

        return {
            event: eventId(school.id, date),
            program: PROGRAM,
            programStage: STAGE,
            orgUnit: school.id,
            occurredAt: date,
            status: 'COMPLETED',
            dataValues,
        }
    })
}

// Example number of learners for a school (150-450)
const makeLearners = (school) =>
    between(makeRandom(hash(`learners-${school.id}`)), 150, 450)

// ---------- What DHIS2 answered ----------
const printImportReport = ({ status, body }) => {
    const stats = body?.stats ?? body?.response?.stats
    if (stats) {
        console.log(
            `DHIS2 answered: created ${stats.created}, updated ${stats.updated}, deleted ${stats.deleted}, ignored ${stats.ignored}`
        )
    } else {
        console.log(`DHIS2 answered with HTTP ${status}`)
    }
    const errors =
        body?.validationReport?.errorReports ??
        body?.response?.validationReport?.errorReports ??
        []
    errors.slice(0, 10).forEach((error) => console.error(` - ${error.message}`))
    if (errors.length > 10) {
        console.error(` ... and ${errors.length - 10} more errors`)
    }
}

// ---------- Main ----------
const main = async () => {
    console.log(`Instance: ${url}`)

    // The schools assigned to the School Inspection program, with their real IDs
    const program = await mustGet(
        `programs/${PROGRAM}?fields=displayName,organisationUnits[id,displayName]`
    )
    const schools = [...(program.organisationUnits ?? [])].sort((a, b) =>
        a.displayName.localeCompare(b.displayName)
    )

    const existing = await mustGet(
        `tracker/events?program=${PROGRAM}&orgUnit=${DISTRICT}&orgUnitMode=DESCENDANTS&fields=event,orgUnit,occurredAt&pageSize=5000`
    )
    // Newer DHIS2 versions call the list "events", older ones "instances"
    const existingEvents = existing.events ?? existing.instances ?? []
    const existingIds = new Set(existingEvents.map(({ event }) => event))

    const ourIds = new Set(
        schools.flatMap((school) =>
            VISIT_DATES.map((date) => eventId(school.id, date))
        )
    )
    // A school has real history if it has an inspection that is not ours
    // and is from before our own testing
    const hasRealHistory = (school) =>
        existingEvents.some(
            ({ event, orgUnit, occurredAt }) =>
                orgUnit === school.id &&
                !ourIds.has(event) &&
                (occurredAt ?? '').slice(0, 10) < OWN_TESTING_FROM
        )

    const toSeed = schools.filter((school) => !hasRealHistory(school))
    const skipped = schools.filter(hasRealHistory)
    const events = toSeed.flatMap(makeVisits)
    const learners = Object.fromEntries(
        schools.map((school) => [school.id, makeLearners(school)])
    )

    console.log(`Program: ${program.displayName}, ${schools.length} schools`)
    console.log(
        `\nSchools that already have earlier inspections (left alone): ${skipped.length}`
    )
    skipped.forEach((school) =>
        console.log(` - ${school.displayName} (${school.id})`)
    )
    console.log(
        `\nSchools that get ${VISIT_DATES.length} example visits each: ${toSeed.length}`
    )
    toSeed.forEach((school) =>
        console.log(` - ${school.displayName} (${school.id})`)
    )

    if (remove) {
        // Only delete the example visits that are actually in DHIS2
        const toDelete = [...ourIds]
            .filter((id) => existingIds.has(id))
            .map((event) => ({ event }))
        console.log(`\nDeleting ${toDelete.length} example visits ...`)
        if (toDelete.length > 0) {
            printImportReport(
                await api('tracker?async=false&importStrategy=DELETE', {
                    method: 'POST',
                    body: JSON.stringify({ events: toDelete }),
                })
            )
        }
        const deleted = await api(LEARNERS_KEY, { method: 'DELETE' })
        await api(IDS_KEY, { method: 'DELETE' })
        console.log(
            deleted.ok
                ? 'Deleted the example learner numbers and the list of IDs.'
                : 'No example learner numbers to delete.'
        )
        return
    }

    if (!write) {
        console.log(
            `\nNothing was changed. This would add ${events.length} example visits and learner numbers for ${schools.length} schools.`
        )
        console.log('Run again with --write to add them.')
        return
    }

    console.log(`\nAdding ${events.length} example visits ...`)
    if (events.length > 0) {
        // CREATE_AND_UPDATE: running the script twice does not make duplicates
        printImportReport(
            await api('tracker?async=false&importStrategy=CREATE_AND_UPDATE', {
                method: 'POST',
                body: JSON.stringify({ events }),
            })
        )
    }

    const savedLearners = await saveToDataStore(LEARNERS_KEY, learners)
    console.log(
        savedLearners.ok
            ? `Saved example learner numbers for ${schools.length} schools.`
            : `Could not save the learner numbers (HTTP ${savedLearners.status}).`
    )

    // Which inspections are example data: ID, school and date
    const ids = events.map(({ event, orgUnit, occurredAt }) => ({
        event,
        orgUnit,
        occurredAt,
    }))
    const savedIds = await saveToDataStore(IDS_KEY, ids)
    console.log(
        savedIds.ok
            ? `Saved the IDs of the example visits in ${IDS_KEY}:`
            : `Could not save the IDs (HTTP ${savedIds.status}). They are:`
    )
    ids.forEach(({ event, orgUnit, occurredAt }) =>
        console.log(` - ${event}  school ${orgUnit}  ${occurredAt}`)
    )
}

main().catch((error) => {
    console.error(`Something went wrong: ${error.message}`)
    process.exit(1)
})
