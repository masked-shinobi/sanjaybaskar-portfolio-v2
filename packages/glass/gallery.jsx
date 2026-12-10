import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {GlassButton,GlassGrid,GlassMaterial,GlassPanel} from './Glass';
function Gallery(){
 const [creative,setCreative]=useState(false);
 return <GlassMaterial><header><b>SB.</b><span>Sanjay Baskar / Design studies</span></header><main><h1>Component collection</h1><GlassGrid>
 <GlassPanel wide><small>Identity</small><h2>Sanjay Baskar</h2><p aria-live="polite">{creative?'Creative work · Shinobi Black VS Code Theme':'Developer work · TrashNetX and StoreIt Web'}</p><div className="actions"><GlassButton aria-pressed={!creative} onClick={()=>setCreative(false)}>Developer</GlassButton><GlassButton aria-pressed={creative} onClick={()=>setCreative(true)}>Creative</GlassButton></div></GlassPanel>
 <GlassPanel tone="amber"><small>Journey</small><h2>From research to software.</h2><p>AI/ML research at King Faisal University. Computer Science and Engineering at SRM.</p></GlassPanel>
 <GlassPanel><small>Technical stack</small><h2>Tools I use</h2><div className="tags">{['Python','Next.js','Docker','TensorFlow'].map(t=><span key={t}>{t}</span>)}</div></GlassPanel>
 <GlassPanel wide><small>Contact</small><h2>Build something together.</h2><p>Available for freelance software development.</p><div className="actions"><GlassButton href="mailto:maskedprogrammer.in@gmail.com">Start a conversation ↗</GlassButton><GlassButton round href="https://github.com/masked-shinobi" aria-label="Open Sanjay’s GitHub profile">GH</GlassButton></div></GlassPanel>
 </GlassGrid></main></GlassMaterial>;
}
createRoot(document.getElementById('root')).render(<Gallery/>);
