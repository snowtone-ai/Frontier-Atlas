import * as Dialog from '@radix-ui/react-dialog'
import * as Toggle from '@radix-ui/react-toggle'
import { ArrowLeft, ArrowUpRight, Bookmark, SearchX, X } from 'lucide-react'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import type { Note } from './model.ts'
import { emptyNote, interests, intents, safeUrl } from './model.ts'

let dialogTrigger: HTMLElement | null = null

export function Back({onClick, children = '戻る'}: {onClick:()=>void;children?:ReactNode}) {
  return <button className="button ghost back" onClick={onClick}><ArrowLeft size={16}/>{children}</button>
}
export function PageIntro({id, title, description, action}: {id?:string;title:string;description:string;action?:ReactNode}) {
  return <header className="page-intro">
    <div><h1 id={id} tabIndex={-1} data-route-focus>{title}</h1><p>{description}</p></div>
    {action}
  </header>
}
export function Save({ saved, toggle }: { saved: boolean; toggle: () => void }) {
  return <Toggle.Root className="button secondary" pressed={saved} onPressedChange={toggle} aria-label="保存する">
    <Bookmark size={17} fill={saved?'currentColor':'none'}/> 保存
  </Toggle.Root>
}
export function Empty({ title, children, error = false }: { title: string; children?: ReactNode; error?: boolean }) {
  return <div className="empty">
    <div role={error?'alert':'status'}><SearchX size={28} aria-hidden="true"/><strong>{title}</strong></div>
    {children}
  </div>
}
export function Sheet({ title, description, close, children, wide = false }: {
  title: string; description: string; close: () => void; children: ReactNode; wide?: boolean
}) {
  const trigger = useRef(dialogTrigger)
  return <Dialog.Root open onOpenChange={open => { if(!open) close() }}>
    <Dialog.Portal>
      <Dialog.Overlay className="sheet-overlay"/>
      <Dialog.Content className={'sheet'+(wide?' wide':'')} onCloseAutoFocus={event => {
        event.preventDefault()
        requestAnimationFrame(() => {
          if(document.querySelector('[role="dialog"]')) return
          const previous = trigger.current
          const target = previous?.isConnected ? previous : document.querySelector<HTMLElement>('.global-search')
          target?.focus({preventScroll:true})
        })
      }}>
        <div className="sheet-head">
          <div><Dialog.Title>{title}</Dialog.Title><Dialog.Description>{description}</Dialog.Description></div>
          <Dialog.Close asChild><button className="icon-button" aria-label="閉じる" title="閉じる"><X size={19}/></button></Dialog.Close>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
export function markDialogTrigger() {
  const active = document.activeElement
  dialogTrigger = active instanceof HTMLElement && active!==document.body ? active : null
}
export function LinkOut({ href, children }: { href: string; children: ReactNode }) {
  return safeUrl(href) ? <a className="source-link" href={href} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={15} aria-label="別タブ"/></a> : <span>{children}</span>
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}
export function Evaluation({ note = emptyNote, onChange, compact = false }: {
  note?: Note; onChange: (changes: Partial<Note>) => void; compact?: boolean
}) {
  return <div className="rating">
    <div className="rating-line">
      <Field label="面白さ"><select value={note.interest} onChange={event=>onChange({interest:event.target.value})}>
        <option value="">未評価</option>{interests.map(value=><option key={value}>{value}</option>)}
      </select></Field>
      {!compact && <Field label="実現意欲"><select value={note.intent} onChange={event=>onChange({intent:event.target.value})}>
        <option value="">未評価</option>{intents.map(value=><option key={value}>{value}</option>)}
      </select></Field>}
    </div>
    {!compact && <>
      <Field label="惹かれた理由"><textarea value={note.reason} onChange={event=>onChange({reason:event.target.value})} rows={2} placeholder="何を面白いと思いましたか？"/></Field>
      <Field label="メモ"><textarea value={note.memo} onChange={event=>onChange({memo:event.target.value})} rows={2}/></Field>
      <Field label="タグ（読点で区切る）"><input key={note.tags.join('、')} defaultValue={note.tags.join('、')} onBlur={event=>{
        const tags = [...new Set(event.target.value.split(/[、,]/).map(tag=>tag.trim()).filter(Boolean))]
        if(tags.join('、')!==note.tags.join('、')) onChange({tags})
      }}/></Field>
    </>}
  </div>
}
export function Badge({ children, tone='' }: {children:ReactNode; tone?: string}) { return <span className={'badge '+tone}>{children}</span> }
