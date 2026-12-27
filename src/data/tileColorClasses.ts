/** Třídy s barvami dlaždice (PeriodicTable.css); společné pro celou tabulku i plochu ?stranka=…. */

import type { ChemicalElement, ElementCategory } from './elements'

/** Be, Mg: stejná horní/spodní paleta jako ostatní „klasické“ kovy (.pt-fill-kov). */
const ALKALINE_EARTH_NO_GROUP_RING = new Set([4, 12])

function groupRingClass(cat: ElementCategory, z: number): string {
  if (cat === 'alkali-metal') return 'pt-ring-alkali'
  if (cat === 'alkaline-earth') {
    if (ALKALINE_EARTH_NO_GROUP_RING.has(z)) return ''
    return 'pt-ring-alkaline-earth'
  }
  if (cat === 'halogen') return 'pt-ring-halogen'
  if (cat === 'noble-gas') return 'pt-ring-noble'
  if (cat === 'lanthanide') return 'pt-ring-lanthanide'
  if (cat === 'actinide') return 'pt-ring-actinide'
  return ''
}

function tileFamilyClass(cat: ElementCategory): string {
  if (cat === 'metalloid') return 'pt-fill-metalloid'
  if (
    cat === 'nonmetal' ||
    cat === 'halogen' ||
    cat === 'noble-gas'
  ) {
    return 'pt-fill-nekov'
  }
  return 'pt-fill-kov'
}

/** Ca, Sr, Ba, Ra ve druhém sloupci — vlastní červená paleta. */
const COL2_CA_SR_BA_RA = new Set([20, 38, 56, 88])

function col2CaRaClass(z: number, col: number): string {
  return col === 2 && COL2_CA_SR_BA_RA.has(z) ? 'pt-col-2-ca-ra' : ''
}

/** Uhlík, dusík, kyslík, fosfor, síra — vlastní obrys a podložka. */
const NONMETAL_CNOPS_Z = new Set([6, 7, 8, 15, 16])

function nonmetalCnopsClass(z: number, cat: ElementCategory): string {
  return cat === 'nonmetal' && NONMETAL_CNOPS_Z.has(z)
    ? 'pt-nonmetal-cnops'
    : ''
}

function astatineTileClass(z: number): string {
  return z === 85 ? 'pt-element-at' : ''
}

export function tileColorClasses(el: ChemicalElement, col: number): string[] {
  return [
    tileFamilyClass(el.category),
    groupRingClass(el.category, el.z),
    col === 1 ? 'pt-col-1' : '',
    col2CaRaClass(el.z, col),
    nonmetalCnopsClass(el.z, el.category),
    astatineTileClass(el.z),
  ]
}
