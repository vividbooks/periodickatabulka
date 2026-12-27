/**
 * Zadání úlohy z adresy → které prvky mu odpovídají. V adrese je jen to, co žák ví ze zadání
 * (4. perioda a 17. skupina, vzorec, model obalu); řešení počítá plocha.
 *
 * Více podmínek platí najednou. „Možná“ je prvek, na kterém se tabulky a učebnice neshodnou
 * (astat, selen, uměle připravené prvky): není potřeba ho označit, ale chyba to není.
 */

import { ELEMENTS, type ChemicalElement } from '../data/elements'
import { ELEMENT_LATIN_PAREN } from '../data/elementLatinParen'
import { SHELL_ELECTRONS_BY_ATOMIC_NUMBER } from '../data/shellsFromPeriodicTableJson'
import { ZS_ELEMENT_CORE } from '../data/zsElementCore'

export type Shoda = 'ano' | 'mozna' | 'ne'
type Podminka = (el: ChemicalElement) => Shoda

const anoNe = (plati: boolean): Shoda => (plati ? 'ano' : 'ne')
const malymi = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const seznam = (text: string) => text.split(';').filter(Boolean)

export function prvek(co: string): ChemicalElement {
  const el = ELEMENTS.find((e) => e.symbol === co) ?? ELEMENTS.find((e) => malymi(e.nameCs) === malymi(co))
  if (!el) throw new Error(`Neznámý prvek: ${co}`)
  return el
}

export const perioda = (el: ChemicalElement) => (el.row > 7 ? el.row - 2 : el.row)
/** Lanthanoidy a aktinoidy vypsané pod tabulkou číslo skupiny nemají. */
export const skupina = (el: ChemicalElement) => (el.row > 7 ? null : el.col)
const hlavni = (el: ChemicalElement) => skupina(el) !== null && (el.col <= 2 || el.col >= 13)
const valencni = (el: ChemicalElement) => (el.z === 2 ? 2 : el.col <= 2 ? el.col : el.col - 10)
export const obalAtomu = (z: number) => [...SHELL_ELECTRONS_BY_ATOMIC_NUMBER[z]]

const zna = (text: string) => new Set(text.split(' '))
const ALKALICKE = zna('Li Na K Rb Cs Fr')
const HALOGENY = zna('F Cl Br I')
const VZACNE = zna('He Ne Ar Kr Xe Rn')
const POLOKOVY = zna('B Si Ge As Sb Te')
/** U těchhle se zařazení mezi kovy, polokovy a nekovy v tabulkách liší, nebo není ověřené. */
const NEJISTE = zna('Se Po At Cn Nh Fl Mc Lv Ts Og')

const DRUHY: Record<string, Podminka> = {
  alkalicky: (el) => anoNe(ALKALICKE.has(el.symbol)),
  halogen: (el) => (HALOGENY.has(el.symbol) ? 'ano' : el.col === 17 && el.row > 5 && el.row < 8 ? 'mozna' : 'ne'),
  vzacny: (el) => (VZACNE.has(el.symbol) ? 'ano' : el.symbol === 'Og' ? 'mozna' : 'ne'),
  polokov: (el) => (POLOKOVY.has(el.symbol) ? 'ano' : NEJISTE.has(el.symbol) ? 'mozna' : 'ne'),
  nekov: (el) => (NEJISTE.has(el.symbol) ? 'mozna' : anoNe(['nonmetal', 'halogen', 'noble-gas'].includes(el.category))),
  kov: (el) => (NEJISTE.has(el.symbol) ? 'mozna' : anoNe(!POLOKOVY.has(el.symbol) && !['nonmetal', 'halogen', 'noble-gas'].includes(el.category))),
}

/** Prvky, ze kterých se skládá něco známého; v zadání je jen název té věci. */
const LATKY: Record<string, string> = {
  bronz: 'Cu;Sn', mosaz: 'Cu;Zn', ocel: 'Fe;C', pajka: 'Pb;Sn',
  tuha: 'C', ozon: 'O', zapalky: 'P', vzduch: 'N', sopka: 'S',
  chlorofyl: 'Mg', kosti: 'Ca', krev: 'Fe',
  balonek: 'He', zarovka: 'Ar', panel: 'Si', bazen: 'Cl', stitna: 'I', panev: 'F',
}

/** „17“, „17;18“ nebo „Mg+1“ = o jeden proton víc než hořčík. */
function protonovaCisla(text: string): number[] {
  return seznam(text).map((cast) => {
    const [, znacka, posun] = cast.match(/^([A-Z][a-z]?)([+-]\d+)$/) ?? []
    return znacka ? prvek(znacka).z + Number(posun) : Number(cast)
  })
}

const stejneValencni = (pocet: number, krome?: number): Podminka => (el) => {
  if (el.z === krome) return 'ne'
  if (hlavni(el)) return anoNe(valencni(el) === pocet)
  // Přechodné kovy: poslední vrstva může mít stejně elektronů, ve skupině to ale vidět není.
  return obalAtomu(el.z).at(-1) === pocet ? 'mozna' : 'ne'
}

/** Větší atom leží níž a víc vlevo; stejně roste i reaktivita kovů 1. a 2. skupiny. */
const vicVlevoDole = (a: ChemicalElement, b: ChemicalElement) => perioda(a) >= perioda(b) && a.col <= b.col

export type ModelAtomu = { z: number; obal: number[] }
/** `2-8-1` + náboj: protonů je tolik, kolik elektronů, a k tomu náboj. */
export function modelAtomu(obal: string, naboj: number): ModelAtomu {
  const vrstvy = obal.split('-').map(Number)
  return { z: vrstvy.reduce((a, b) => a + b, 0) + naboj, obal: vrstvy }
}

export const nabidka = (params: URLSearchParams) => {
  const text = params.get('nabidka')
  return text ? new Set(seznam(text).map((s) => prvek(s).z)) : null
}

export function shody(params: URLSearchParams): (el: ChemicalElement) => Shoda {
  const podminky: Podminka[] = []
  const kdyz = (nazev: string, vyrob: (hodnota: string) => Podminka) => {
    const hodnota = params.get(nazev)
    if (hodnota) podminky.push(vyrob(hodnota))
  }
  const jen = (cisla: number[]): Podminka => (el) => anoNe(cisla.includes(el.z))

  kdyz('prvek', (v) => jen(seznam(v).map((s) => prvek(s).z)))
  kdyz('mezinarodne', (v) => (el) => anoNe(ELEMENT_LATIN_PAREN[el.z]?.toLowerCase() === v))
  kdyz('protony', (v) => jen(protonovaCisla(v)))
  kdyz('nukleony', (v) => jen([Number(v) - Number(params.get('neutrony'))]))
  kdyz('skupina', (v) => (el) => anoNe(skupina(el) === Number(v)))
  kdyz('perioda', (v) => (el) => anoNe(perioda(el) === Number(v)))
  kdyz('vrstev', (v) => (el) => anoNe(perioda(el) === Number(v)))
  kdyz('valence', (v) => (Number(v) ? stejneValencni(Number(v)) : stejneValencni(valencni(prvek(v)), prvek(v).z)))
  // Kolik elektronů atom odevzdá nebo přijme, aby měl poslední vrstvu plnou.
  kdyz('odevzda', (v) => stejneValencni(Number(v)))
  kdyz('prijme', (v) => stejneValencni(8 - Number(v)))
  kdyz('obal', (v) => jen([modelAtomu(v, 0).z]))
  kdyz('model', (v) => jen([modelAtomu(v, Number(params.get('naboj') ?? 0)).z]))
  kdyz('druh', (v) => DRUHY[v])
  kdyz('skupenstvi', (v) => (el) => anoNe(malymi(ZS_ELEMENT_CORE[el.z]?.stavPriStp ?? '') === v))
  kdyz('latka', (v) => jen(seznam(LATKY[v]).map((s) => prvek(s).z)))
  kdyz('vzorec', (v) => jen((v.match(/[A-Z][a-z]?/g) ?? []).map((s) => prvek(s).z)))
  // Podobné vlastnosti = stejná skupina; vodík mezi alkalické kovy nepatří.
  kdyz('podobny', (v) => (el) => anoNe(skupina(el) === prvek(v).col && el.z !== prvek(v).z && el.z !== 1))
  // „Reaguje prudčeji než draslík, ale klidněji než cesium“ = ve skupině leží mezi nimi.
  kdyz('meziPrvky', (v) => {
    const [nad, pod] = seznam(v).map(prvek)
    return (el) => anoNe(skupina(el) === nad.col && el.row > nad.row && el.row < pod.row)
  })
  const mezi = nabidka(params)
  if (mezi) podminky.push((el) => anoNe(mezi.has(el.z)))

  const vyhovi: Podminka = (el) => {
    const vysledky = podminky.map((p) => p(el))
    return vysledky.includes('ne') ? 'ne' : vysledky.includes('mozna') ? 'mozna' : 'ano'
  }
  const nej = params.get('nej')
  if (!nej) return vyhovi
  const uchazeci = ELEMENTS.filter((el) => vyhovi(el) === 'ano')
  const nejvic = nej === 'velky' || nej === 'reaktivni'
  return (el) => anoNe(uchazeci.includes(el) && uchazeci.every((jiny) => (nejvic ? vicVlevoDole(el, jiny) : vicVlevoDole(jiny, el))))
}

/** Obal atomu nebo iontu do tří vrstev; `stabilni` = elektrony se odevzdají nebo přijmou tak, aby poslední vrstva byla plná. */
export function cilovyObal(el: ChemicalElement, naboj: string): number[] {
  const v = valencni(el)
  const q = naboj === 'stabilni' ? (v <= 3 ? v : v - 8) : Number(naboj)
  const obal = [...obalAtomu(el.z), 0, 0].slice(0, 3)
  const posledni = obalAtomu(el.z).length - 1
  obal[posledni] -= q
  return obal
}
