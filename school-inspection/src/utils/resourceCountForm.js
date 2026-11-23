import i18n from '@dhis2/d2-i18n'

// Allow an empty field or a whole number, 0 or more.
export const isValidCount = (value) =>
    value === '' || (/^\d+$/.test(value) && Number(value) >= 0)

// Show the recorded value and its year. Missing values are not zero.
export const lastCountText = (value, year) =>
    value === null || value === undefined
        ? i18n.t('No earlier count recorded.', { nsSeparator: false })
        : year
          ? i18n.t('Last recorded count: {{count}} ({{year}})', {
                nsSeparator: false,
                count: value,
                year,
            })
          : i18n.t('Last recorded count: {{count}}', {
                nsSeparator: false,
                count: value,
            })

// Split names like "Sciences, Level 2" into a subject and level.
// Other category layouts use a plain list of fields.
export const toGrid = (combos) => {
    if (combos.length === 0 || !combos.every((c) => c.name.includes(', '))) {
        return null
    }
    const parts = combos.map((combo) => {
        const [row, column] = combo.name.split(', ')
        return { ...combo, row, column }
    })
    const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true })
    return {
        rows: [...new Set(parts.map((p) => p.row))].sort(byName),
        columns: [...new Set(parts.map((p) => p.column))].sort(byName),
        cells: Object.fromEntries(
            parts.map((p) => [`${p.row}|${p.column}`, p])
        ),
    }
}

// Keep only the selected subject, with levels in order.
export const combosForSubject = (grid, subject) =>
    grid.columns
        .map((column) => grid.cells[`${subject}|${column}`])
        .filter(Boolean)

export const mismatchText = (check) =>
    i18n.t(
        'The categories add up to {{total}}, but you entered {{expected}} in the inspection form. Change the numbers so they match before saving.',
        { total: check.total, expected: check.count }
    )
export const missingText = (check) =>
    check.count !== null
        ? i18n.t(
              'You entered {{expected}} in the inspection form, so count them here too.',
              { expected: check.count }
          )
        : i18n.t(
              'You answered Yes in the inspection form, so count it here too.'
          )
