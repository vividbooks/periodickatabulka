/** Výřez skutečné tabulky: dlaždice a barvy jako v aplikaci, velikost podle rámce, na telefonu jen potřebné skupiny. */

import { useState, type CSSProperties } from 'react'
import { ELEMENTS, PERIODIC_TABLE_CELL_PX as BUNKA, PERIODIC_TABLE_GAP_PX as MEZERA, type ChemicalElement } from '../data/elements'
import { tileColorClasses } from '../data/tileColorClasses'
import { perioda } from './podminky'
import '../components/PeriodicTable.css'

export type Znacka = 'vybrano' | 'spravne' | 'chyba'
export type Policko = {
  /** Prázdné políčko slepé tabulky; `text` = co do něj žák položil. */
  prazdne?: boolean
  text?: string
  znacka?: Znacka
  /** Není v nabídce. */
  utlumene?: boolean
  vypnute?: boolean
}

const ROZTEC = BUNKA + MEZERA
/** Řádek má navíc místo na spodní hranu dlaždice. */
const RADEK = ROZTEC + BUNKA * 0.05
const OSA = 60
const PREDEL = 14
const POD_TABULKOU = 40
const ZALOZKY = 52
/** Prst potřebuje aspoň 40 px. */
const CIL = 40

const HLAVNI = [1, 2, 13, 14, 15, 16, 17, 18]
const VSECHNY = Array.from({ length: 18 }, (_, i) => i + 1)
const STRANY = [VSECHNY.slice(0, 6), VSECHNY.slice(6, 12), VSECHNY.slice(12)]
const radky = (pocet: number) => Array.from({ length: pocet }, (_, i) => i + 1)

const x = (skupiny: number[], i: number) => OSA + MEZERA + i * ROZTEC + (skupiny[i] - skupiny[0] > i ? PREDEL : 0)
const y = (radek: number) => OSA + MEZERA + (radek - 1) * RADEK + (radek > 7 ? POD_TABULKOU : 0)
const rozmer = (skupiny: number[], pocet: number) => ({ sirka: x(skupiny, skupiny.length - 1) + ROZTEC + MEZERA, vyska: y(pocet) + RADEK })

type Vyrez = { skupiny: number[]; pocet: number; strany?: boolean }

/** Největší výřez, do kterého se dá trefit prstem; když se nevejde žádný, ten s největšími políčky. */
function vyber(sirka: number, vyska: number, potrebne: ChemicalElement[]) {
  const vyrezy: Vyrez[] = [{ skupiny: VSECHNY, pocet: 9 }, { skupiny: VSECHNY, pocet: 7 }]
  if (potrebne.some((el) => el.col > 2 && el.col < 13)) vyrezy.push({ skupiny: STRANY[0], pocet: 7, strany: true })
  else {
    vyrezy.push({ skupiny: HLAVNI, pocet: 7 })
    if (potrebne.every((el) => el.row <= 4)) vyrezy.push({ skupiny: HLAVNI, pocet: 4 })
  }
  const s = vyrezy.map((v) => {
    const r = rozmer(v.skupiny, v.pocet)
    return { ...v, meritko: Math.min(sirka / r.sirka, (vyska - (v.strany ? ZALOZKY : 0)) / r.vyska, 0.62) }
  })
  return s.find((v) => v.meritko * ROZTEC >= CIL) ?? s.reduce((a, b) => (b.meritko > a.meritko ? b : a))
}

type Props = {
  sirka: number
  vyska: number
  /** Prvky, které musí být vidět nebo na dosah (řešení, nabídka, kartičky). */
  potrebne: ChemicalElement[]
  policko: (el: ChemicalElement) => Policko
  onKlik: (el: ChemicalElement) => void
  /** Šedé dlaždice, když by barva prozradila odpověď. */
  bezBarev?: boolean
  /** Řešení slovy; vejde se do prázdného místa nahoře. */
  popisek?: string
  /** Který prvek má být na telefonu vidět jako první. */
  ukaz?: ChemicalElement
}

const SEDA = { '--tile-face': '#cbd5e1', '--tile-rim-top': '#e2e8f0', '--tile-rim-bot': '#94a3b8', '--tile-ink': '#1e293b' } as CSSProperties

export function Tabulka({ sirka, vyska, potrebne, policko, onKlik, bezBarev, popisek, ukaz }: Props) {
  const [strana, setStrana] = useState(() => (ukaz ? Math.floor((ukaz.col - 1) / 6) : 0))
  const vyrez = vyber(sirka, vyska, potrebne)
  const skupiny = vyrez.strany ? STRANY[strana] : vyrez.skupiny
  const { sirka: w, vyska: h } = rozmer(skupiny, vyrez.pocet)
  const pole = { left: 0, top: 0, width: w, height: h, transform: `scale(${vyrez.meritko})` }

  // Volné místo tabulky: nad přechodnými kovy, jinak v 1. periodě mezi vodíkem a heliem.
  const volne = skupiny.map((s, i) => ({ s, i })).filter(({ s }) => (vyrez.skupiny.length === 18 ? s > 2 && s < 13 : s > 1 && s < 18))

  return (
    <div className="st-tabulka">
      {vyrez.strany ? (
        <div className="st-zalozky" role="group" aria-label="Skupiny">
          <span>Skupiny</span>
          {STRANY.map((s, i) => (
            <button key={s[0]} type="button" className={`vb-tl ${i === strana ? '' : 'vb-tl--vedlejsi'}`} data-oznaceno={ELEMENTS.some((el) => s.includes(el.col) && policko(el).znacka) || undefined} aria-pressed={i === strana} onClick={() => setStrana(i)}>
              {`${s[0]}–${s[5]}`}
            </button>
          ))}
        </div>
      ) : null}
      <div style={{ position: 'relative', width: w * vyrez.meritko, height: h * vyrez.meritko }}>
        <div className="periodic-table-root st-mrizka" data-pt-lod="1" style={pole}>
          {skupiny.map((s, i) => <span key={`s${s}`} className="st-osa" style={{ left: x(skupiny, i), top: 0, width: BUNKA, height: OSA }}>{s}</span>)}
          {radky(vyrez.pocet).map((r) => <span key={`r${r}`} className="st-osa" style={{ left: 0, top: y(r), width: OSA, height: BUNKA }}>{r > 7 ? r - 2 : r}</span>)}
          {ELEMENTS.filter((el) => el.row <= vyrez.pocet && skupiny.includes(el.col)).map((el) => {
            const p = policko(el)
            const misto = { position: 'absolute', left: x(skupiny, skupiny.indexOf(el.col)), top: y(el.row), ...(bezBarev && !p.prazdne ? SEDA : {}) } as CSSProperties
            const kde = el.row > 7 ? `${perioda(el)}. perioda, pod tabulkou` : `${el.row}. perioda, ${el.col}. skupina`
            return (
              <div
                key={el.z}
                data-policko={el.z}
                className={['pt-cell-slot', ...tileColorClasses(el, el.col), p.prazdne ? 'st-prazdne' : '', p.utlumene ? 'st-utlumene' : '', p.znacka ? `st-${p.znacka}` : ''].filter(Boolean).join(' ')}
                style={misto}
              >
                {p.prazdne ? null : <div className="pt-cell-underlay" aria-hidden />}
                <button type="button" className="pt-cell" disabled={p.vypnute || p.utlumene} aria-pressed={p.znacka !== undefined} aria-label={p.prazdne ? `prázdné políčko, ${kde}${p.text ? `, ${p.text}` : ''}` : `${el.symbol}, protonové číslo ${el.z}, ${kde}`} onClick={() => onKlik(el)}>
                  {p.prazdne ? (
                    p.text ? <span className="st-polozeno" data-dlouhe={p.text.length > 3 || undefined}>{p.text}</span> : null
                  ) : (
                    <>
                      <span className="pt-znum">{el.z}</span>
                      <span className="pt-sym">{el.symbol}</span>
                    </>
                  )}
                </button>
              </div>
            )
          })}
          {popisek && volne.length ? (
            <p className="st-popisek" data-velky={vyrez.skupiny.length === 18 || undefined} role="status" style={{ left: x(skupiny, volne[0].i), top: y(1), width: volne.length * ROZTEC - MEZERA, height: vyrez.skupiny.length === 18 ? 3 * RADEK - 24 : BUNKA }}>{popisek}</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
