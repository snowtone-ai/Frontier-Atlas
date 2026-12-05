import { useState } from 'react'
import { ChevronRight, CircleDot } from 'lucide-react'
import type { Card, Personal } from './model.ts'

const colors = ['#a8b6ff', '#90d8f3', '#f5c17f', '#b1ddc6', '#d7badf', '#cfdb87']
const rings = [24, 53, 82, 111, 140]
const center = { x: 220, y: 164 }
const number = new Intl.NumberFormat('ja-JP')

export function SurveyMap({ groups, seen, onSelect }: {
  groups: { name: string; cards: Card[] }[]
  seen: Personal['seen']
  onSelect: (name: string) => void
}) {
  const [active, setActive] = useState('')
  const maximum = Math.max(...groups.map(group => group.cards.length))
  const sectors = groups.map((group, index) => {
    const angle = ((index + .5) / groups.length * 2 - .5) * Math.PI
    const distance = 72 + 65 * group.cards.length / maximum
    return {
      ...group,
      x: center.x + Math.cos(angle) * distance,
      y: center.y + Math.sin(angle) * distance,
      color: colors[index % colors.length],
      visited: group.cards.filter(card => seen[card.id]).length,
    }
  })
  const visited = sectors.reduce((sum, group) => sum + group.visited, 0)
  const total = sectors.reduce((sum, group) => sum + group.cards.length, 0)
  return <div className="survey">
    <div className="survey-plot">
      <svg viewBox="0 0 440 328" aria-hidden="true">
        <path className="survey-frame" d="M14 36V14H36 M404 14H426V36 M426 292V314H404 M36 314H14V292"/>
        <path className="survey-axis" d="M25 164H415 M220 18V310 M102 46L338 282 M102 282L338 46"/>
        {rings.map(ring => <circle key={ring} className="survey-ring" cx={center.x} cy={center.y} r={ring}/>)}
        <circle className="survey-origin" cx={center.x} cy={center.y} r="4"/>
        {sectors.map(({name, x, y, color, cards, visited}) => <g key={name} color={color}
          className="survey-target" data-active={active === name} onPointerEnter={() => setActive(name)}
          onPointerLeave={() => setActive('')} onClick={() => onSelect(name)}>
          <path className="survey-ray" d={`M${center.x} ${center.y} L${x} ${y}`}/>
          <circle className="survey-crosshair" cx={x} cy={y} r="20"/>
          <circle className="survey-dot" cx={x} cy={y} r={4 + 10 * Math.sqrt(cards.length / maximum)}/>
          <circle className="survey-visited" cx={x} cy={y} r="20" pathLength="100"
            strokeDasharray={`${100 * visited / cards.length} 100`} transform={`rotate(-90 ${x} ${y})`}/>
          <circle className="survey-hit" cx={x} cy={y} r="37"><title>{name} {visited}/{cards.length}</title></circle>
        </g>)}
      </svg>
      <div className="survey-count"><CircleDot size={13}/><b aria-label={`表示内の閲覧 ${visited} / ${total} 件`}>{number.format(visited)}/{number.format(total)}</b></div>
    </div>
    <ul className="survey-sectors" aria-label="調査分野">
      {sectors.map(({name, cards, color, visited}) => <li key={name}>
        <button className="survey-sector" data-active={active === name} onPointerEnter={() => setActive(name)}
          onPointerLeave={() => setActive('')} onFocus={() => setActive(name)} onBlur={() => setActive('')}
          onClick={() => onSelect(name)}>
          <i className="survey-signal" style={{ backgroundColor: color }}/>
          <span>{name}</span>
          <small aria-label={`閲覧 ${visited} / ${cards.length} 件`}>{visited}<i>/</i>{cards.length}</small>
          <ChevronRight size={14}/>
        </button>
      </li>)}
    </ul>
  </div>
}
