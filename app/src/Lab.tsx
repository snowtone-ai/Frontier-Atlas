import { useEffect, useMemo, useState } from 'react'
import {
  Background, Controls, Handle, Position, ReactFlow, useNodesState, type Connection, type Edge, type Node, type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ArrowRight, Boxes, Copy, Download, FlaskConical, Import, List, Link2, Map, Plus, Redo2, Sparkles, Trash2, Undo2 } from 'lucide-react'
import type { Board, BoardNode, Card, Catalog, Detail, Personal, World } from './model.ts'
import { addEdge, addNode, markdownBoard, removeNode, searchMatch, worldRef } from './model.ts'
import { exportFile } from './storage.ts'
import { Badge, Empty, Field, markDialogTrigger, Sheet } from './ui.tsx'

type FlowNode=Node<{title:string;kind:string},'knowledge'>
function KnowledgeNode({ data }: NodeProps<FlowNode>) {
  return <div className="knowledge-node">
    <Handle type="target" position={Position.Left}/><small>{data.kind}</small><strong>{data.title}</strong><Handle type="source" position={Position.Right}/>
  </div>
}
const nodeTypes={knowledge:KnowledgeNode}
type Props = {
  catalog: Catalog; personal: Personal; board: Board; worldList: World[]; canUndo: boolean; canRedo:boolean;
  selectBoard:(id:string)=>void; newBoard:()=>void; duplicateBoard:()=>void; saveBoard:(board:Board,record?:boolean)=>void;
  undo:()=>void; redo:()=>void; openRef:(ref:string)=>void; importBoard:()=>void; editWorld:(board:Board)=>void;
  createAI:()=>void; detail:(id:string)=>Promise<Detail|undefined>; notify:(message:string)=>void;
}
const flowNodes = (board:Board, selection:string):FlowNode[] => board.nodes.map(node=>({
  id:node.id, position:{x:node.x,y:node.y}, data:{title:node.title,kind:node.ref.startsWith('world:')?'WORLDS':node.ref?'ATLAS':'自作ノード'},
  type:'knowledge', selected:node.id===selection, ariaLabel:node.title,
}))
export default function Lab(props:Props) {
  const {board,catalog,personal,worldList,saveBoard,notify}=props
  const [selection,setSelection]=useState('')
  const [nodes,setNodes,onNodesChange]=useNodesState<FlowNode>(flowNodes(board,''))
  const [selectedEdge,setSelectedEdge]=useState('')
  const [panel,setPanel]=useState<'add'|'connect'|'rename'|'export'|''>('')
  const [mobileView,setMobileView]=useState<'list'|'map'>(()=>matchMedia('(max-width: 760px)').matches?'list':'map')
  const [query,setQuery]=useState('')
  const [customTitle,setCustomTitle]=useState('')
  const [name,setName]=useState(board.title)
  const [from,setFrom]=useState('')
  const [to,setTo]=useState('')
  const [label,setLabel]=useState('')
  const [editNode,setEditNode]=useState<BoardNode|null>(null)
  const selected=board.nodes.find(node=>node.id===selection)
  const edge=board.edges.find(row=>row.id===selectedEdge)
  const liveCards = useMemo(()=>new Set(catalog.cards.map(card=>card.id)),[catalog.cards])
  const liveWorlds = useMemo(()=>new Set(worldList.map(world=>worldRef(world.id))),[worldList])
  const refExists = (ref:string) => !ref || liveCards.has(ref) || liveWorlds.has(ref)
  useEffect(()=>{setNodes(flowNodes(board,selection))},[board.nodes,selection])
  const edges=useMemo<Edge[]>(()=>board.edges.map(row=>({id:row.id,source:row.from,target:row.to,label:row.label,selected:selectedEdge===row.id,
    labelShowBg:true,ariaLabel:row.label,style:{strokeWidth:1.7,stroke:selectedEdge===row.id?'#a4eee0':'#629fa9'}})),[board.edges,selectedEdge])
  const list = [
    ...catalog.cards.map((card:Card)=>({id:card.id,title:card.title,meta:card.facet})),
    ...worldList.map(world=>({id:worldRef(world.id),title:world.title,meta:'WORLDS'}))
  ].filter(row=>searchMatch(query,[row.title,row.meta]))
  function open(kind:typeof panel) {
    markDialogTrigger()
    if (kind==='rename') setName(board.title)
    if (kind==='add') {setQuery('');setCustomTitle('')}
    setPanel(kind)
  }
  function add(ref:string,title:string) {
    const next=addNode(board,ref,title)
    if(next===board) {notify('この項目はすでにボードにあります。');return}
    saveBoard(next)
    setSelection(next.nodes.at(-1)!.id)
    setPanel('')
    notify('ボードに追加しました。')
  }
  function connect(event:Connection) {
    if(!event.source||!event.target||event.source===event.target)return
    setFrom(event.source);setTo(event.target);setLabel('');open('connect')
  }
  function startConnect() {
    setFrom(selection||board.nodes[0]?.id||'');setTo(board.nodes.find(node=>node.id!==(selection||board.nodes[0]?.id))?.id||'')
    setLabel('');open('connect')
  }
  async function boardText(prompt=false) {
    const refs=board.nodes.filter(node=>liveCards.has(node.ref))
    const evidence=await Promise.all(refs.map(async node=>{
      try {return [node.ref,(await props.detail(node.ref))?.sources.filter(source=>source.url).map(source=>source.url).slice(0,4)||[]] as const}
      catch {return [node.ref,[]] as const}
    }))
    const sourceMap = new globalThis.Map<string,readonly string[]>(evidence)
    const text=markdownBoard(board,ref=>sourceMap.get(ref)||[])
    if (!prompt) {exportFile('frontier-atlas-board.md',text,true);return}
    const prepared='以下は私が選んだ調査材料です。観測と仮説を区別し、原典の支持範囲と反証できる条件を示す未来構想を一つ作ってください。\n\n'+text+
      '\n返答には日本語の説明と、読み込み用JSONを付けてください。JSONは type="frontier-atlas/world", version=1, world={id:"draft",title,origin:"ai",description,evidence,uncertainty,role,visual:"flow",members:[ここにあるカードID],anchors:[],scenes:[{label,change,effect}]} を使ってください。\n\nカードID: '+refs.map(node=>node.ref).join(', ')
    try {await navigator.clipboard.writeText(prepared);notify('ChatGPT用プロンプトをコピーしました。')}
    catch {exportFile('frontier-atlas-ai-prompt.md',prepared,true);notify('利用できるクリップボードがないため、ファイルに保存しました。')}
  }
  return <div className="inner lab-page">
    <div className="section-head page-heading split">
      <div><div className="eyebrow"><FlaskConical size={17}/> LAB</div><h1 tabIndex={-1} data-route-focus>知識をつなぐ</h1><p>調査カードを置き、自分の問いと関係を描く。</p></div>
      <button className="button primary" onClick={()=>props.editWorld(board)}><Sparkles size={17}/> 世界として描く</button>
    </div>
    <div className="lab-toolbar panel">
      <Field label="ボード"><select value={board.id} onChange={e=>props.selectBoard(e.target.value)}>{personal.boards.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></Field>
      <div className="tool-group">
        <button className="button secondary" onClick={props.newBoard}><Plus size={16}/>新規</button>
        <button className="button ghost" onClick={()=>open('rename')}>名称変更</button>
        <button className="button ghost" onClick={props.duplicateBoard}><Copy size={16}/>複製</button>
      </div>
      <div className="tool-group">
        <button className="icon-button" aria-label="元に戻す" title="元に戻す" onClick={props.undo} disabled={!props.canUndo}><Undo2 size={18}/></button>
        <button className="icon-button" aria-label="やり直す" title="やり直す" onClick={props.redo} disabled={!props.canRedo}><Redo2 size={18}/></button>
      </div>
      <div className="tool-group">
        <button className="button ghost" onClick={props.importBoard}><Import size={16}/>読み込み</button>
        <button className="button ghost" onClick={()=>open('export')}><Download size={16}/>書き出し</button>
      </div>
    </div>
    <div className="lab-grid">
      <section className="panel canvas-panel">
        <div className="canvas-head split">
          <div><strong>{board.title}</strong><small>{board.nodes.length} ノード · {board.edges.length} 関係</small></div>
          <div className="segmented" aria-label="ボード表示">
            <button aria-pressed={mobileView==='map'} onClick={()=>setMobileView('map')}><Map size={15}/>キャンバス</button>
            <button aria-pressed={mobileView==='list'} onClick={()=>setMobileView('list')}><List size={15}/>一覧</button>
          </div>
        </div>
        {mobileView==='map'?<div className="canvas-wrap">
          <ReactFlow<FlowNode> key={board.id} className="atlas-flow dark" nodeTypes={nodeTypes}
            nodes={nodes} edges={edges} defaultViewport={board.viewport} minZoom={.2} maxZoom={2.5}
            deleteKeyCode={null} selectionKeyCode={null}
            onNodesChange={onNodesChange}
            onNodeClick={(_,node)=>{setSelection(node.id);setSelectedEdge('')}}
            onEdgeClick={(_,row)=>{setSelectedEdge(row.id);setSelection('')}}
            onPaneClick={()=>{setSelection('');setSelectedEdge('')}}
            onConnect={connect}
            onNodeDragStop={(_,node)=>saveBoard({...board,nodes:board.nodes.map(row=>row.id===node.id?{...row,...node.position}:row)})}
            onMoveEnd={(_,viewport)=>{if(viewport.x!==board.viewport.x||viewport.y!==board.viewport.y||viewport.zoom!==board.viewport.zoom)saveBoard({...board,viewport},false)}}>
            <Background gap={21} size={1.2} color="#37535f"/>
            <Controls showInteractive={false} position="bottom-left" aria-label="表示倍率と全体表示"/>
          </ReactFlow>
          {!nodes.length&&<div className="canvas-empty"><Boxes size={33}/><h2>最初の材料を置く</h2><p>ATLASからカードを持ち込むか、ここで自分の問いを加えます。</p><button className="button primary" onClick={()=>open('add')}><Plus size={16}/>材料を追加</button></div>}
        </div>:<div className="board-list">
          {!board.nodes.length&&<Empty title="ボードに材料がありません"><button className="button primary" onClick={()=>open('add')}>材料を追加</button></Empty>}
          {board.nodes.map(row=><button key={row.id} className="record-button" aria-pressed={selection===row.id}
            onClick={()=>{setSelection(row.id);setSelectedEdge('')}}><span className="record-text"><strong>{row.title}</strong><small>{row.memo||(!refExists(row.ref)?'元情報が見つからない':row.ref?'調査・構想':'自作ノード')}</small></span><ArrowRight size={16}/></button>)}
          {board.edges.map(row=><button className="record-button" key={row.id} aria-pressed={selectedEdge===row.id} onClick={()=>{setSelection('');setSelectedEdge(row.id)}}>
            <Link2 size={17}/><span className="record-text"><strong>{row.label}</strong><small>{board.nodes.find(n=>n.id===row.from)?.title} → {board.nodes.find(n=>n.id===row.to)?.title}</small></span></button>)}
        </div>}
        <div className="canvas-actions">
          <button className="button primary" onClick={()=>open('add')}><Plus size={17}/>材料を追加</button>
          <button className="button secondary" disabled={board.nodes.length<2} onClick={startConnect}><Link2 size={17}/>関係をつくる</button>
          <small>変更は端末内に保存</small>
        </div>
      </section>
      <aside className="lab-aside">
        <section className="panel panel-padding">
          <div className="eyebrow"><Boxes size={16}/> ボードの材料</div>
          {selected?<div className="node-inspector" key={selected.id}>
            <h3>{selected.title}</h3>
            <Badge>{selected.ref?'参照ノード':'自作ノード'}</Badge>
            {selected.memo&&<p className="preserve-lines">{selected.memo}</p>}
            <div className="stack">
              <button className="button secondary" onClick={()=>{markDialogTrigger();setEditNode(selected)}}>名前・メモ・位置を編集</button>
              {selected.ref&&(refExists(selected.ref)?<button className="button ghost" data-journey={selected.ref} onClick={()=>props.openRef(selected.ref)}>元の項目を見る <ArrowRight size={15}/></button>:<p className="muted">元情報が見つからない</p>)}
              <button className="button ghost danger" onClick={()=>{saveBoard(removeNode(board,selected.id));setSelection('');notify('ノードを削除しました。元に戻せます。')}}><Trash2 size={15}/>ノードを削除</button>
            </div>
          </div>:edge?<div className="node-inspector">
            <h3>{edge.label}</h3><Badge>あなたの関係</Badge>
            <div className="stack"><button className="button secondary" onClick={()=>{setFrom(edge.from);setTo(edge.to);setLabel(edge.label);open('connect')}}>関係を編集</button>
              <button className="button ghost danger" onClick={()=>{saveBoard({...board,edges:board.edges.filter(row=>row.id!==edge.id)});setSelectedEdge('');notify('関係を削除しました。元に戻せます。')}}><Trash2 size={15}/>関係を削除</button></div>
          </div>:<p className="muted">材料や関係線を選ぶと、メモや参照先を確認できます。</p>}
        </section>
        <section className="panel panel-padding lab-export">
          <div className="eyebrow"><Sparkles size={16}/> 構想を広げる</div>
          <p>このボードで選んだ材料と原典を、ChatGPTに貼れる形で持ち出せます。</p>
          <button className="button secondary" disabled={!board.nodes.length} onClick={()=>void boardText(true)}><Copy size={16}/>プロンプトをコピー</button>
          <button className="button ghost" onClick={props.createAI}><Import size={16}/>AIの構想を取り込む</button>
        </section>
      </aside>
    </div>
    {panel==='add'&&<Sheet title="材料を追加" description="調査カード、世界、または自分のメモを置く。" close={()=>setPanel('')}>
      <Field label="カタログ内を検索"><input autoFocus value={query} onChange={e=>setQuery(e.target.value)}/></Field>
      <ul className="command-results">{list.slice(0,20).map(row=><li key={row.id}><button className="record-button" onClick={()=>add(row.id,row.title)}><span className="record-text"><strong>{row.title}</strong><small>{row.meta}</small></span><Plus size={16}/></button></li>)}</ul>
      {!list.length&&<p className="muted">一致する項目がありません。</p>}
      {list.length>20&&<small className="muted">先頭20件 · 検索で絞り込めます</small>}
      <form className="inline-form" onSubmit={e=>{e.preventDefault();if(customTitle.trim())add('',customTitle.trim())}}>
        <Field label="自作ノードの名称"><input value={customTitle} onChange={e=>setCustomTitle(e.target.value)}/></Field>
        <button className="button secondary" disabled={!customTitle.trim()}>自作ノードを追加</button>
      </form>
    </Sheet>}
    {panel==='rename'&&<Sheet title="ボードの名称変更" description="ボードの材料や関係を保持します。" close={()=>setPanel('')}>
      <form onSubmit={e=>{e.preventDefault();if(name.trim()){saveBoard({...board,title:name.trim()});setPanel('')}}}>
        <Field label="ボード名"><input required value={name} onChange={e=>setName(e.target.value)}/></Field>
        <button className="button primary">名称を保存</button>
      </form>
    </Sheet>}
    {panel==='connect'&&<Sheet title={edge?'関係を編集':'関係をつくる'} description="二つの材料を選んで、自分の言葉で関係を示します。" close={()=>setPanel('')}>
      <form onSubmit={e=>{e.preventDefault();if(!label.trim()||!from||!to||from===to)return;const next=edge?{...board,edges:board.edges.map(row=>row.id===edge.id?{...row,from,to,label:label.trim()}:row)}:addEdge(board,from,to,label.trim());saveBoard(next);setPanel('');notify(next===board?'同じ関係があります。':'関係を保存しました。')}}>
        <Field label="始点"><select value={from} onChange={e=>setFrom(e.target.value)}>{board.nodes.map(row=><option value={row.id} key={row.id}>{row.title}</option>)}</select></Field>
        <Field label="終点"><select value={to} onChange={e=>setTo(e.target.value)}>{board.nodes.map(row=><option value={row.id} key={row.id}>{row.title}</option>)}</select></Field>
        <Field label="関係のラベル"><input required value={label} onChange={e=>setLabel(e.target.value)} placeholder="両者はどうつながる？"/></Field>
        <button className="button primary" disabled={!label.trim()||from===to}>関係を保存</button>
      </form>
    </Sheet>}
    {panel==='export'&&<Sheet title="ボードの書き出し" description="JSONは別の端末への読み込みに使えます。" close={()=>setPanel('')}>
      <div className="dialog-actions"><button className="button secondary" onClick={()=>void boardText()}>Markdown</button>
      <button className="button primary" onClick={()=>exportFile('frontier-atlas-board.json',{type:'frontier-atlas/board',version:1,board})}>JSON</button></div>
    </Sheet>}
    {editNode&&<Sheet title="ノードを編集" description="名前・補足メモ・座標を調整します。" close={()=>setEditNode(null)}>
      <form onSubmit={e=>{e.preventDefault();if(editNode.title.trim()){saveBoard({...board,nodes:board.nodes.map(row=>row.id===editNode.id?editNode:row)});setEditNode(null);notify('ノードを保存しました。')}}}>
        <Field label="ノード名"><input required value={editNode.title} onChange={e=>setEditNode({...editNode,title:e.target.value})}/></Field>
        <Field label="ノードのメモ"><textarea rows={3} value={editNode.memo} onChange={e=>setEditNode({...editNode,memo:e.target.value})}/></Field>
        <div className="rating-line">
          <Field label="横位置"><input type="number" value={editNode.x} onChange={e=>setEditNode({...editNode,x:Number(e.target.value)})}/></Field>
          <Field label="縦位置"><input type="number" value={editNode.y} onChange={e=>setEditNode({...editNode,y:Number(e.target.value)})}/></Field>
        </div>
        <button className="button primary">ノードを保存</button>
      </form>
    </Sheet>}
  </div>
}
