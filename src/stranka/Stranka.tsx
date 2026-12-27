/**
 * Pracovní plocha pro Vividboard (`?stranka=…`): jen tabulka, ve které žák vybírá.
 *
 *   najdi   jeden prvek (další klepnutí výběr přesune)
 *   oznac   víc prvků; `pocet` = kolik jich stačí, bez něj všechny, které zadání splňují
 *   umisti  kartičky do prázdných políček: `prvky`, `karta=znacka|protony|obal`
 *   obal    elektrony do vrstev atomu nebo iontu (Obal.tsx)
 *   cti     jen tabulka; odpověď žák píše ve Vividboardu
 *
 * Zadání se skládá z podmínek v podminky.ts. Vzhled: `nabidka` (jen tyhle prvky jdou vybrat), `barvy=0`
 * (barva by prozradila odpověď), `slepa=1` (políčka bez značek) a `videt=1-18` (co ve slepé tabulce zůstane),
 * `model=2-8-1` a `naboj` (atom, podle kterého žák hledá).
 */

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Atom2DModel } from '../components/Atom2DModel'
import { ELEMENTS, type ChemicalElement } from '../data/elements'
import { Obal } from './Obal'
import { modelAtomu, nabidka, obalAtomu, perioda, prvek, seznam, shody, skupina } from './podminky'
import { Tabulka, type Policko } from './Tabulka'
import { stranka } from './vb'
import './stranka.css'

const params = new URLSearchParams(window.location.search)
const DRUH = stranka?.otazka ?? ''
const POCET = Number(params.get('pocet') ?? 0)
const SLEPA = params.get('slepa') === '1'
const [OD, DO] = (params.get('videt') ?? '0-0').split('-').map(Number)
const jeSkryte = (el: ChemicalElement) => SLEPA && !(el.z >= OD && el.z <= DO)

const DOLNI = '₀₁₂₃₄₅₆₇₈₉'
/** Tabulka má „Jód“ a „Bárium“, učebnice a testy jod a barium. */
const jmeno = (el: ChemicalElement) => ({ I: 'jod', Ba: 'barium' })[el.symbol as string] ?? el.nameCs.toLowerCase()
const misto = (el: ChemicalElement) => `${perioda(el)}. perioda${skupina(el) ? `, ${skupina(el)}. skupina` : ''}`

function useRozmer() {
  const cti = () => ({ w: document.documentElement.clientWidth, h: document.documentElement.clientHeight })
  const [rozmer, setRozmer] = useState(cti)
  useEffect(() => {
    const zmena = () => setRozmer(cti())
    zmena()
    window.addEventListener('resize', zmena)
    return () => window.removeEventListener('resize', zmena)
  }, [])
  return rozmer
}

export function Stranka() {
  const rozmer = useRozmer()
  const [konec, setKonec] = useState(false)

  useEffect(() => {
    stranka?.poVyhodnoceni(() => setKonec(true))
    // Nejdřív písmo, ať značky po ukázání neposkočí.
    const pockej = new Promise((hotovo) => setTimeout(hotovo, 1500))
    void Promise.race([document.fonts.ready, pockej]).then(() => stranka?.pripraveno())
  }, [])

  return (
    <main className="st-plocha">
      {DRUH === 'obal' ? <Obal params={params} konec={konec} siroka={rozmer.w > rozmer.h} />
        : DRUH === 'umisti' ? <Umisti {...rozmer} konec={konec} />
        : <Vyber {...rozmer} konec={konec} />}
    </main>
  )
}

type Plocha = { w: number; h: number; konec: boolean }

function Vyber({ w, h, konec }: Plocha) {
  const shoda = useMemo(() => shody(params), [])
  const mezi = useMemo(() => nabidka(params), [])
  const spravne = useMemo(() => ELEMENTS.filter((el) => shoda(el) === 'ano'), [shoda])
  const [vybrane, setVybrane] = useState<number[]>([])

  const pocet = DRUH === 'najdi' ? 1 : POCET
  const splneno = vybrane.every((z) => shoda(ELEMENTS[z - 1]) !== 'ne')
    && (pocet ? vybrane.length === pocet : spravne.every((el) => vybrane.includes(el.z)))

  useEffect(() => {
    if (konec || DRUH === 'cti') return
    const prvky = vybrane.map((z) => ELEMENTS[z - 1])
    const co = prvky.length > 8 ? `vybráno prvků: ${prvky.length}`
      : SLEPA ? `vybráno ${prvky.map(misto).join('; ')}`
      : `vybráno ${prvky.map((el) => el.symbol).join(', ')}`
    stranka?.stav(prvky.length ? co : null, prvky.length > 0 && splneno)
  }, [vybrane, splneno, konec])

  const klik = ({ z }: ChemicalElement) => {
    if (konec) return
    setVybrane((v) => (v.includes(z) ? v.filter((jiny) => jiny !== z) : DRUH === 'oznac' ? [...v, z] : [z]))
  }

  const policko = (el: ChemicalElement): Policko => {
    const vybrany = vybrane.includes(el.z)
    const znacka = !konec || DRUH === 'cti' ? (vybrany ? 'vybrano' as const : undefined)
      : shoda(el) === 'ano' || (vybrany && shoda(el) === 'mozna') ? 'spravne' as const
      : vybrany ? 'chyba' as const : undefined
    return { prazdne: !konec && jeSkryte(el), znacka, vypnute: konec, utlumene: mezi ? !mezi.has(el.z) : konec && DRUH !== 'cti' && !znacka }
  }

  const popisek = !konec || DRUH === 'cti' || !spravne.length ? undefined
    : spravne.length === 1 ? `${jmeno(spravne[0])} (${spravne[0].symbol}), ${misto(spravne[0])}`
    : spravne.length <= 8 ? spravne.map(jmeno).join(', ') : 'Správné prvky jsou zelené.'

  const potrebne = useMemo(() => {
    const nabizene = mezi ? ELEMENTS.filter((el) => mezi.has(el.z)) : []
    // Stačí-li pár kovů z mnoha, vystačí si telefon s hlavními skupinami.
    const vHlavnich = spravne.filter((el) => el.col <= 2 || el.col >= 13)
    return [...nabizene, ...(pocet && vHlavnich.length >= pocet ? vHlavnich : spravne), ...(DRUH === 'cti' && params.get('kde') ? [prvek(params.get('kde')!)] : [])]
  }, [mezi, spravne, pocet])

  const model = params.get('model')
  const atom = model ? modelAtomu(model, Number(params.get('naboj') ?? 0)) : null
  const vedle = w >= 900
  const vyskaTabulky = atom && !vedle ? h * (h < 500 ? 0.5 : 0.62) : h
  const tabulka = (
    <Tabulka key={String(konec)} ukaz={konec ? spravne[0] : undefined} sirka={atom && vedle ? w - 380 - 36 : w} vyska={vyskaTabulky} potrebne={potrebne} policko={policko} onKlik={klik} bezBarev={params.get('barvy') === '0' && !konec} popisek={popisek} />
  )
  if (!atom) return tabulka
  return (
    <div className={`st-s-modelem ${vedle ? 'st-s-modelem--vedle' : ''}`}>
      <div className="st-atom" inert><Atom2DModel element={ELEMENTS[atom.z - 1]} shells={atom.obal} neutralNucleus={!konec} /></div>
      {tabulka}
    </div>
  )
}

function Umisti({ w, h, konec }: Plocha) {
  const karty = useMemo(() => seznam(params.get('prvky') ?? '').map(prvek), [])
  const zakryte = useMemo(() => {
    const jen = params.get('zakryto')
    const z = new Set(jen ? seznam(jen).map((s) => prvek(s).z) : [])
    return (el: ChemicalElement) => (jen ? z.has(el.z) : jeSkryte(el))
  }, [])
  /** Kam žák kartičky položil: políčko (protonové číslo) → pořadí kartičky. */
  const [polozene, setPolozene] = useState<Record<number, number>>({})
  const kde = (i: number) => Object.keys(polozene).map(Number).find((z) => polozene[z] === i)
  const [vRuce, setVRuce] = useState<number | null>(0)
  const tah = useRef<{ i: number; x: number; y: number; hybe: boolean } | null>(null)
  const [posun, setPosun] = useState<{ i: number; x: number; y: number } | null>(null)

  const spravneUmistene = karty.filter((el, i) => polozene[el.z] === i).length
  useEffect(() => {
    if (!konec) stranka?.stav(Object.keys(polozene).length ? `správně ${spravneUmistene} z ${karty.length}` : null, spravneUmistene === karty.length)
  }, [polozene, spravneUmistene, karty.length, konec])

  const text = (el: ChemicalElement) => {
    const karta = params.get('karta') ?? 'znacka'
    return karta === 'obal' ? obalAtomu(el.z).join(', ') : karta === 'protony' ? `${[...String(el.z)].map((c) => DOLNI[Number(c)]).join('')}${el.symbol}` : el.symbol
  }

  const poloz = (i: number, z: number) => {
    const nove = Object.fromEntries(Object.entries(polozene).filter(([misto, karta]) => karta !== i && Number(misto) !== z))
    nove[z] = i
    setPolozene(nove)
    const obsazene = Object.values(nove)
    const dalsi = karty.findIndex((_, j) => !obsazene.includes(j))
    setVRuce(dalsi < 0 ? null : dalsi)
  }
  const klik = (el: ChemicalElement) => {
    if (konec || !zakryte(el)) return
    if (polozene[el.z] !== undefined && polozene[el.z] !== vRuce) setVRuce(polozene[el.z])
    else if (vRuce !== null) poloz(vRuce, el.z)
  }

  const dolu = (i: number) => (ev: PointerEvent<HTMLButtonElement>) => {
    if (konec) return
    ev.currentTarget.setPointerCapture(ev.pointerId)
    tah.current = { i, x: ev.clientX, y: ev.clientY, hybe: false }
    setVRuce(i)
  }
  const pohyb = (ev: PointerEvent) => {
    const t = tah.current
    if (!t) return
    const dx = ev.clientX - t.x
    const dy = ev.clientY - t.y
    if (Math.hypot(dx, dy) > 8) t.hybe = true
    if (t.hybe) setPosun({ i: t.i, x: dx, y: dy })
  }
  const nahoru = (ev: PointerEvent) => {
    const t = tah.current
    tah.current = null
    setPosun(null)
    if (!t?.hybe || ev.type === 'pointercancel') return
    const cil = document.elementsFromPoint(ev.clientX, ev.clientY).map((e) => e.closest<HTMLElement>('[data-policko]')).find(Boolean)
    const el = cil ? ELEMENTS[Number(cil.dataset.policko) - 1] : null
    if (el && zakryte(el)) poloz(t.i, el.z)
  }

  const policko = (el: ChemicalElement): Policko => {
    const karta = polozene[el.z]
    if (konec) {
      const znacka = karty.includes(el) ? 'spravne' as const : karta !== undefined ? 'chyba' as const : undefined
      return { znacka, vypnute: true, utlumene: !znacka }
    }
    if (!zakryte(el)) return { vypnute: true }
    return { prazdne: true, text: karta === undefined ? undefined : text(karty[karta]), znacka: karta !== undefined && karta === vRuce ? 'vybrano' : undefined }
  }

  return (
    <div className="st-umisti">
      <Tabulka key={String(konec)} ukaz={konec ? karty[0] : undefined} sirka={w} vyska={h - 62} potrebne={karty} policko={policko} onKlik={klik} popisek={konec ? karty.map((el) => `${jmeno(el)} (${el.symbol})`).join(', ') : undefined} />
      <div className="st-karty">
        {karty.map((el, i) => {
          const stav = konec ? (polozene[el.z] === i ? 'st-karta--spravne' : 'st-karta--chyba') : i === vRuce ? 'st-karta--vruce' : kde(i) !== undefined ? 'st-karta--polozena' : ''
          return (
            <button key={el.z} type="button" className={`st-karta ${stav}`} disabled={konec} aria-pressed={i === vRuce} data-karta={i}
              style={posun?.i === i ? { transform: `translate(${posun.x}px, ${posun.y}px)`, zIndex: 80, pointerEvents: 'none' } : undefined}
              onPointerDown={dolu(i)} onPointerMove={pohyb} onPointerUp={nahoru} onPointerCancel={nahoru}
              // Jen z klávesnice; po puštění taženého prstem by kartičku znovu vzal do ruky.
              onClick={(ev) => ev.detail === 0 && setVRuce(i)}>
              {text(el)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
