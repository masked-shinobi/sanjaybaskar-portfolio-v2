import React, {useId, useMemo} from 'react';
import {motion, useMotionValue, useSpring, useMotionTemplate, useReducedMotion} from 'motion/react';
import './glass.css';

const spring = {type:'spring', stiffness:360, damping:29};

export function GlassGrid({children}) {
  return <div className="sb-grid">{children}</div>;
}

export function GlassMaterial({children}) {
  const id = 'lens'+useId().replace(/[^a-z0-9]/gi,'');
  const map = useMemo(()=>{
    if(typeof document==='undefined') return '';
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d');
    if(!ctx) return '';
    const pixels=ctx.createImageData(64,64);
    for(let y=0;y<64;y++) for(let x=0;x<64;x++){
      const u=(x-31.5)/31.5,v=(y-31.5)/31.5;
      pixels.data.set([128+118*u**7,128+118*v**7,128,255],4*(64*y+x));
    }
    ctx.putImageData(pixels,0,0);
    return canvas.toDataURL();
  },[]);
  return <div className="sb-material" style={{'--bend':'url(#'+id+')'}}>
    <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}><filter id={id} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB"><feImage href={map} width="100%" height="100%" preserveAspectRatio="none" result="normal"/><feDisplacementMap in="SourceGraphic" in2="normal" scale="16" xChannelSelector="R" yChannelSelector="G"/></filter></svg>{children}</div>;
}

export function GlassButton({children, href, round=false, ...props}){
  const reduced=useReducedMotion();
  const Control=href?motion.a:motion.button;
  return <Control {...(href?{href}:{type:'button'})} {...props} className={'sb-button'+(round?' round':'')} whileHover={reduced?undefined:{y:-2}} whileTap={reduced?undefined:{scale:.955}} transition={spring}>{children}</Control>;
}

export function GlassPanel({children, wide=false, tone='blue'}){
  const reduced=useReducedMotion();
  const x=useMotionValue(-200),y=useMotionValue(-200),alpha=useMotionValue(0);
  const sx=useSpring(x,spring),sy=useSpring(y,spring),opacity=useSpring(alpha,spring);
  const mask=useMotionTemplate`radial-gradient(circle 124px at ${reduced?x:sx}px ${reduced?y:sy}px, black 15%, transparent)`;
  function reveal(e){
    const box=e.currentTarget.getBoundingClientRect();
    x.set(e.clientX-box.left);y.set(e.clientY-box.top);alpha.set(1);
  }
  return <section className={'sb-panel '+tone+(wide?' wide':'')} onPointerMove={reveal} onPointerDown={reveal} onPointerLeave={()=>alpha.set(0)} onFocus={e=>{
    const box=e.currentTarget.getBoundingClientRect(),target=e.target.getBoundingClientRect();
    x.set(target.left-box.left+target.width/2);y.set(target.top-box.top+target.height/2);alpha.set(1);
  }} onBlur={()=>alpha.set(0)}>
    <motion.div aria-hidden="true" className="sb-underlay" style={{maskImage:mask,WebkitMaskImage:mask,opacity:reduced?alpha:opacity}}/>
    <motion.div aria-hidden="true" className="sb-cursor" style={{x:reduced?x:sx,y:reduced?y:sy,opacity:reduced?alpha:opacity}}/>
    <div className="sb-interior">{children}</div>
  </section>;
}
