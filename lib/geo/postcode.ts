/**
 * Keeps only the postcode sector ("CB2 1AB" becomes "CB2 1"), or the district if that is all there is.
 * A sector covers a few thousand addresses, so it never points at one building.
 */
export function toSector(input: string): string | null {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const full = s.match(/^([A-Z]{1,2}\d[A-Z\d]?)(\d)[A-Z]{2}$/)
  if (full) return `${full[1]} ${full[2]}`
  const spaced = input.trim().toUpperCase().match(/^([A-Z]{1,2}\d[A-Z\d]?)\s+(\d)$/)
  if (spaced) return `${spaced[1]} ${spaced[2]}`
  return /^[A-Z]{1,2}\d[A-Z\d]?$/.test(s) ? s : null
}
