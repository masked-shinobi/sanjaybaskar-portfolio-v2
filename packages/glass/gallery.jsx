import React,{useState} from 'react';
import art from './reference-art.json';
import {createRoot} from 'react-dom/client';
import {GlassButton,GlassGrid,GlassMaterial,GlassPanel} from './Glass';
function Gallery(){
 const [creative,setCreative]=useState(false);
 return <GlassMaterial><header><b>SB.</b><span>Sanjay Baskar / Design studies</span></header><main><h1 className="sr">Portfolio component collection</h1><GlassGrid>
 <GlassPanel wide><img className="portrait" src={art.portrait} alt="Sanjay Baskar"/><div className="choice"><small>Choose your work collection</small><h2>Sanjay Baskar</h2><p aria-live="polite">{creative?'Creative work · Shinobi Black VS Code Theme':'Developer work · TrashNetX and StoreIt Web'}</p><div className="actions"><GlassButton round aria-pressed={!creative} onClick={()=>setCreative(false)}>Developer</GlassButton><GlassButton round aria-pressed={creative} onClick={()=>setCreative(true)}>Creative</GlassButton></div></div></GlassPanel>
 <GlassPanel tone="amber"><img className="journey-art" alt="" src={art.journey}/><small>My journey</small><h2>From research to software.</h2><p>AI/ML research at King Faisal University. Computer Science and Engineering at SRM.</p></GlassPanel>
 <GlassPanel><small>Engineering toolkit</small><h2>Technical stack</h2><div className="tags">{['Python','Next.js','Docker','TensorFlow'].map(t=><span key={t}>{t}</span>)}</div></GlassPanel>
 <GlassPanel wide><small>Available for opportunities</small><h2>Let’s collaborate.</h2><p>Available for freelance software development.</p><div className="actions"><GlassButton href="mailto:maskedprogrammer.in@gmail.com">Start a conversation ↗</GlassButton><GlassButton round href="https://github.com/masked-shinobi" aria-label="Open Sanjay’s GitHub profile">GH</GlassButton></div></GlassPanel>
 </GlassGrid></main></GlassMaterial>;
}
createRoot(document.getElementById('root')).render(<Gallery/>);
