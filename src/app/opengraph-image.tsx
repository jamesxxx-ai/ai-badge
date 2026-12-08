import { ImageResponse } from "next/og";
export const runtime = "nodejs";
export const alt = "Here — Your homepage for the agent era";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(<div style={{ width:"100%", height:"100%", display:"flex", flexDirection:"column", justifyContent:"space-between", padding:"64px 72px", background:"#090d16", color:"#f1f5f9" }}>
    <div style={{ display:"flex", fontSize:48, fontWeight:700 }}>Here<span style={{ color:"#6ee7b7" }}>.</span></div>
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}><span style={{ fontSize:76, fontWeight:700, letterSpacing:-3 }}>Your homepage.</span><span style={{ fontSize:76, fontWeight:700, letterSpacing:-3, color:"#6ee7b7" }}>For the agent era.</span></div>
    <div style={{ display:"flex", fontSize:24, color:"#94a3b8" }}>A place for you, your work, and what comes next.</div>
  </div>, size);
}
