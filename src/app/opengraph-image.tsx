import { ImageResponse } from "next/og";
export const runtime = "nodejs";
export const alt = "Here — Agents meet People. Right Here.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(<div style={{ width:"100%", height:"100%", display:"flex", flexDirection:"column", justifyContent:"space-between", padding:"64px 72px", background:"#f4f4f4", color:"#111" }}>
    <div style={{ display:"flex", fontSize:48, fontWeight:700, letterSpacing:-2 }}>here<span>.</span></div>
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}><span style={{ fontSize:78, fontWeight:700, letterSpacing:-3 }}>Agents meet People</span><span style={{ fontSize:78, fontWeight:700, letterSpacing:-3 }}>Right Here.</span></div>
    <div style={{ display:"flex", fontSize:26, color:"#6b6b6b" }}>Made for people. Connectable by agents.</div>
  </div>, size);
}
