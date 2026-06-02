'use client';

import { useEffect, useRef } from 'react';

interface Point3D { x: number; y: number; z: number; }
interface Network3DProps { scrollProgress: number; }

export default function Network3D({ scrollProgress }: Network3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pitch   = useRef(-14);
  const yaw     = useRef(30);
  const zoom    = useRef(1.0);
  const focusX  = useRef(0);
  const focusY  = useRef(-5);
  const focusZ  = useRef(0);
  const scrollProgressRef = useRef(0);

  useEffect(() => { scrollProgressRef.current = scrollProgress; }, [scrollProgress]);

  const cameraZ = 300;
  const fov     = 450;

  const wave1 = useRef(0);
  const wave2 = useRef(-45);
  const wave3 = useRef(-90);

  const packets = useRef([
    { progress: 0.00, houseIdx: 0, speed: 0.0068 },
    { progress: 0.28, houseIdx: 1, speed: 0.0058 },
    { progress: 0.55, houseIdx: 2, speed: 0.0075 },
    { progress: 0.42, houseIdx: 0, speed: 0.0072 },
    { progress: 0.76, houseIdx: 1, speed: 0.0052 },
    { progress: 0.13, houseIdx: 2, speed: 0.0062 },
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let W = 0, H = 0;

    const resize = () => {
      const p = canvas.parentElement;
      if (p) { W = p.clientWidth; H = p.clientHeight; canvas.width = W; canvas.height = H; }
    };
    resize();
    window.addEventListener('resize', resize);

    // ───────────────────────────────────────────────────────────
    //  GEOMETRY
    // ───────────────────────────────────────────────────────────

    // Tower tip beacon (very top of mast)
    const TIP: Point3D = { x: 0, y: -140, z: 0 };

    // 7 platform levels — y axis: negative = higher up
    const LEVELS = [
      { y: 110, hw: 32 },   // L0 – Ground base
      { y:  75, hw: 24 },   // L1 – Lower section
      { y:  38, hw: 17 },   // L2 – Mid-lower
      { y:   0, hw: 12 },   // L3 – Mid tower
      { y: -40, hw:  8 },   // L4 – Upper tower
      { y: -70, hw:  6 },   // L5 – Equipment deck  ← antennas here
      { y: -95, hw:  4.5 }, // L6 – Top mast platform
    ];

    // Subscriber houses
    const HOUSES: { pos: Point3D; color: string; label: string }[] = [
      { pos: { x: -100, y: 65, z: -30 }, color: '#22c55e', label: 'عائلة أحمد' },
      { pos: { x:  100, y: 70, z: -45 }, color: '#d4af37', label: 'فيلا خالد' },
      { pos: { x:   22, y: 75, z:  95 }, color: '#d4af37', label: 'مكتب الشركة' },
    ];

    // ───────────────────────────────────────────────────────────
    //  MATH HELPERS
    // ───────────────────────────────────────────────────────────

    const rot = (p: Point3D, pa: number, ya: number): Point3D => {
      const pRad = (pa * Math.PI) / 180;
      const yRad = (ya * Math.PI) / 180;
      const cP = Math.cos(pRad), sP = Math.sin(pRad);
      const cY = Math.cos(yRad), sY = Math.sin(yRad);
      const x1 = p.x * cY + p.z * sY;
      const y1 = p.y;
      const z1 = -p.x * sY + p.z * cY;
      return { x: x1, y: y1 * cP - z1 * sP, z: y1 * sP + z1 * cP };
    };

    const proj = (p: Point3D) => {
      const r = rot(
        { x: p.x - (focusX.current||0), y: p.y - (focusY.current||-5), z: p.z - (focusZ.current||0) },
        pitch.current || -14, yaw.current || 30
      );
      const zv = (zoom.current || 1.0);
      const d  = fov + r.z + cameraZ;
      const sc = d !== 0 ? (fov * zv) / d : 1;
      return {
        x:  isNaN(W/2 + r.x * sc) ? W/2 : W/2 + r.x * sc,
        y:  isNaN(H/2 + r.y * sc) ? H/2 : H/2 + r.y * sc,
        sc: isNaN(sc) ? 1 : sc,
        z:  r.z,
      };
    };

    const ln = (a: Point3D, b: Point3D) => {
      const pa = proj(a), pb = proj(b);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    };

    // 4 corners of a level square: [FR, FL, BL, BR]
    const corners = (y: number, hw: number): Point3D[] => [
      { x:  hw, y, z: -hw },
      { x: -hw, y, z: -hw },
      { x: -hw, y, z:  hw },
      { x:  hw, y, z:  hw },
    ];

    // ───────────────────────────────────────────────────────────
    //  DRAW: REALISTIC LATTICE TOWER
    // ───────────────────────────────────────────────────────────

    const drawTower = () => {
      const allC = LEVELS.map(({ y, hw }) => corners(y, hw));

      // ── 1. Main corner LEGS (thickest, most prominent) ───────
      for (let i = 0; i < LEVELS.length - 1; i++) {
        const upperFrac = i / (LEVELS.length - 2);
        const isGold = i >= 4;
        ctx.lineWidth = Math.max(1.0, 2.8 - i * 0.3);
        ctx.strokeStyle = isGold
          ? `rgba(220,185,65,${0.88 + upperFrac * 0.1})`
          : `rgba(165,175,190,${0.88})`;
        for (let c = 0; c < 4; c++) {
          ln(allC[i][c], allC[i+1][c]);
        }
      }

      // ── 2. Horizontal PLATFORM RINGS at each level ───────────
      for (let i = 0; i < LEVELS.length; i++) {
        const isEquip = i === 5;
        ctx.lineWidth = isEquip ? 2.0 : 1.4;
        ctx.strokeStyle = isEquip
          ? 'rgba(212,175,55,0.95)'
          : i >= 4
            ? 'rgba(200,170,55,0.80)'
            : 'rgba(145,160,175,0.80)';
        for (let c = 0; c < 4; c++) {
          ln(allC[i][c], allC[i][(c+1)%4]);
        }
      }

      // ── 3. X-BRACING on all 4 faces between adjacent levels ──
      const faces: [number, number][] = [[0,1],[1,2],[2,3],[3,0]];
      for (let i = 0; i < LEVELS.length - 1; i++) {
        const isGold = i >= 3;
        ctx.lineWidth = 0.9;
        ctx.strokeStyle = isGold
          ? 'rgba(212,175,55,0.42)'
          : 'rgba(110,125,145,0.50)';
        for (const [a, b] of faces) {
          ln(allC[i][a], allC[i+1][b]);
          ln(allC[i][b], allC[i+1][a]);
        }
      }

      // ── 4. MID-LEVEL horizontal rings (extra detail, lower sections) ──
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = 'rgba(120,135,150,0.38)';
      for (let i = 0; i < 4; i++) {
        const mY  = (LEVELS[i].y  + LEVELS[i+1].y)  / 2;
        const mHW = (LEVELS[i].hw + LEVELS[i+1].hw) / 2;
        const mc  = corners(mY, mHW);
        for (let c = 0; c < 4; c++) ln(mc[c], mc[(c+1)%4]);
      }

      // ── 5. K-BRACING second diagonal (V shape inside each bay) ──
      // Only lower 3 sections for extra realistic detail
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = 'rgba(100,115,132,0.32)';
      for (let i = 0; i < 3; i++) {
        const mY  = (LEVELS[i].y  + LEVELS[i+1].y)  / 2;
        const mHW = (LEVELS[i].hw + LEVELS[i+1].hw) / 2;
        const mc  = corners(mY, mHW);
        for (const [a, b] of faces) {
          // V-brace: top-a → mid-center and top-b → mid-center
          const midA = mc[(a+b)/2 | 0]; // approximate middle of face
          ln(allC[i][a], midA);
          ln(allC[i][b], midA);
        }
      }

      // ── 6. TOP MAST: 4 legs converge from last platform → TIP ─
      const topC = allC[LEVELS.length - 1];
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(220,185,65,0.90)';
      for (const c of topC) ln(c, TIP);

      // X-brace between pre-top and top levels (gold)
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = 'rgba(212,175,55,0.45)';
      const preTopC = allC[LEVELS.length - 2];
      for (const [a, b] of faces) {
        ln(preTopC[a], topC[b]);
        ln(preTopC[b], topC[a]);
      }

      // ── 7. FOUNDATION BASE CROSS (ground level detail) ────────
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = 'rgba(90,100,115,0.35)';
      const baseC = allC[0];
      ln(baseC[0], baseC[2]); // diagonal
      ln(baseC[1], baseC[3]); // diagonal

      // ── 8. ANTENNA MOUNTING PLATFORM (horizontal plates at L5) ─
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = 'rgba(212,175,55,0.60)';
      // Extra inner ring, half-width
      const eq = LEVELS[5];
      const innerC = corners(eq.y - 3, eq.hw * 0.55);
      for (let c = 0; c < 4; c++) ln(innerC[c], innerC[(c+1)%4]);
      // Connect outer to inner at corners
      for (let c = 0; c < 4; c++) ln(allC[5][c], innerC[c]);
    };

    // ───────────────────────────────────────────────────────────
    //  DRAW: SECTOR ANTENNA (realistic rectangular panel)
    // ───────────────────────────────────────────────────────────

    const drawSector = (attachY: number, angleDeg: number, glow: number = 0) => {
      const rad = (angleDeg * Math.PI) / 180;
      const cos = Math.cos(rad), sin = Math.sin(rad);

      const pH = 22;    // panel height
      const pW =  4.2;  // panel width
      const pD =  1.6;  // panel depth
      const dist = 9;   // distance from tower axis

      const cx = cos * dist, cz = sin * dist;
      const tx = -sin, tz = cos; // tangent (width direction)
      const hw = pW/2, hd = pD/2, hh = pH/2;

      const box: Point3D[] = [
        // Front face (outward)
        { x: cx + tx*hw + cos*hd, y: attachY - hh, z: cz + tz*hw + sin*hd },
        { x: cx - tx*hw + cos*hd, y: attachY - hh, z: cz - tz*hw + sin*hd },
        { x: cx - tx*hw + cos*hd, y: attachY + hh, z: cz - tz*hw + sin*hd },
        { x: cx + tx*hw + cos*hd, y: attachY + hh, z: cz + tz*hw + sin*hd },
        // Back face (toward tower)
        { x: cx + tx*hw - cos*hd, y: attachY - hh, z: cz + tz*hw - sin*hd },
        { x: cx - tx*hw - cos*hd, y: attachY - hh, z: cz - tz*hw - sin*hd },
        { x: cx - tx*hw - cos*hd, y: attachY + hh, z: cz - tz*hw - sin*hd },
        { x: cx + tx*hw - cos*hd, y: attachY + hh, z: cz + tz*hw - sin*hd },
      ];
      const pp = box.map(p => proj(p));

      const col = glow > 0 ? `rgba(212,175,55,${0.72 + glow*0.28})` : 'rgba(200,165,50,0.80)';
      ctx.fillStyle = 'rgba(6,7,9,0.90)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2;
      if (glow > 0) { ctx.shadowBlur = 10; ctx.shadowColor = '#d4af37'; }

      // Front face (filled + stroke)
      ctx.beginPath();
      ctx.moveTo(pp[0].x, pp[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(pp[i].x, pp[i].y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      // Back face
      ctx.beginPath();
      ctx.moveTo(pp[4].x, pp[4].y);
      for (let i = 5; i < 8; i++) ctx.lineTo(pp[i].x, pp[i].y);
      ctx.closePath(); ctx.stroke();

      // Side edges
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(pp[i].x, pp[i].y);
        ctx.lineTo(pp[i+4].x, pp[i+4].y);
        ctx.stroke();
      }

      // Horizontal RIBS (typical sector antenna pattern)
      ctx.strokeStyle = 'rgba(212,175,55,0.28)';
      ctx.lineWidth = 0.6;
      for (let r = 1; r <= 5; r++) {
        const ry = attachY - hh + pH * (r/6);
        const L = proj({ x: cx - tx*hw + cos*hd, y: ry, z: cz - tz*hw + sin*hd });
        const R = proj({ x: cx + tx*hw + cos*hd, y: ry, z: cz + tz*hw + sin*hd });
        ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(R.x, R.y); ctx.stroke();
      }

      // Center vertical stripe
      ctx.strokeStyle = 'rgba(212,175,55,0.18)';
      const T = proj({ x: cx + cos*hd, y: attachY - hh, z: cz + sin*hd });
      const B = proj({ x: cx + cos*hd, y: attachY + hh, z: cz + sin*hd });
      ctx.beginPath(); ctx.moveTo(T.x, T.y); ctx.lineTo(B.x, B.y); ctx.stroke();

      // Mounting bracket
      const mast = proj({ x: 0, y: attachY, z: 0 });
      const mount = proj({ x: cx - cos*hd, y: attachY, z: cz - sin*hd });
      ctx.strokeStyle = 'rgba(150,150,150,0.50)';
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(mast.x, mast.y); ctx.lineTo(mount.x, mount.y); ctx.stroke();
    };

    // ───────────────────────────────────────────────────────────
    //  DRAW: POWERBEAM DISH (parabolic, with struts + feed horn)
    // ───────────────────────────────────────────────────────────

    const drawPowerBeam = (attachY: number, target: Point3D, glow: number = 0) => {
      const dx = target.x, dy = target.y - attachY, dz = target.z;
      const len = Math.sqrt(dx*dx + dy*dy + dz*dz);
      if (len === 0) return;
      const ux = dx/len, uy = dy/len, uz = dz/len;

      let rx = -uz, ry = 0, rz = ux;
      const rL = Math.sqrt(rx*rx + rz*rz);
      if (rL === 0) return;
      rx /= rL; rz /= rL;
      const sx = uy*rz - uz*ry, sy = uz*rx - ux*rz, sz = ux*ry - uy*rx;

      const R = 9.5, segs = 22, dist = 6.5;
      const cx = ux*dist, cy = attachY + uy*dist, cz = uz*dist;

      // Outer rim
      const rimCol = glow > 0 ? `rgba(230,235,245,${0.7+glow*0.3})` : 'rgba(195,205,220,0.82)';
      ctx.fillStyle = 'rgba(8,10,14,0.92)';
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.3;
      if (glow > 0) { ctx.shadowBlur = 8; ctx.shadowColor = '#ffffff'; }
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const a = (i/segs)*Math.PI*2;
        const c = Math.cos(a)*R, s = Math.sin(a)*R;
        const p = proj({ x: cx+rx*c+sx*s, y: cy+ry*c+sy*s, z: cz+rz*c+sz*s });
        if (i===0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner concentric rings
      [0.32, 0.64].forEach(f => {
        ctx.strokeStyle = `rgba(175,190,210,0.32)`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const a = (i/segs)*Math.PI*2;
          const c = Math.cos(a)*R*f, s = Math.sin(a)*R*f;
          const p = proj({ x: cx+rx*c+sx*s, y: cy+ry*c+sy*s, z: cz+rz*c+sz*s });
          if (i===0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      });

      // Cross struts (4 pairs)
      ctx.strokeStyle = 'rgba(160,175,195,0.38)';
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 4; i++) {
        const a = (i/4)*Math.PI;
        const c = Math.cos(a)*R, s = Math.sin(a)*R;
        const A = proj({ x: cx+rx*c+sx*s, y: cy+ry*c+sy*s, z: cz+rz*c+sz*s });
        const B = proj({ x: cx-rx*c-sx*s, y: cy-ry*c-sy*s, z: cz-rz*c-sz*s });
        ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      }

      // Feed horn arm + tip
      const hL = 9;
      const horn   = proj({ x: cx+ux*hL, y: cy+uy*hL, z: cz+uz*hL });
      const center = proj({ x: cx, y: cy, z: cz });
      ctx.strokeStyle = 'rgba(225,230,240,0.92)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(center.x, center.y); ctx.lineTo(horn.x, horn.y); ctx.stroke();
      ctx.fillStyle = '#d4af37';
      ctx.shadowBlur = 7; ctx.shadowColor = '#d4af37';
      ctx.beginPath(); ctx.arc(horn.x, horn.y, 2.8*horn.sc, 0, Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0;

      // Mounting arm to tower mast
      const mast = proj({ x: 0, y: attachY, z: 0 });
      ctx.strokeStyle = 'rgba(135,145,155,0.55)';
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(mast.x, mast.y); ctx.lineTo(center.x, center.y); ctx.stroke();
    };

    // ───────────────────────────────────────────────────────────
    //  DRAW: LITEBEAM M5 (grid dish on subscriber roof)
    // ───────────────────────────────────────────────────────────

    const drawLiteBeam = (hPos: Point3D) => {
      const cx = hPos.x, cy = hPos.y - 24, cz = hPos.z;
      const dx = TIP.x - cx, dy = TIP.y - cy, dz = TIP.z - cz;
      const len = Math.sqrt(dx*dx + dy*dy + dz*dz);
      if (len === 0) return;
      const ux = dx/len, uy = dy/len, uz = dz/len;

      let rx = -uz, ry = 0, rz = ux;
      const rL = Math.sqrt(rx*rx + rz*rz);
      if (rL <= 0) return;
      rx /= rL; rz /= rL;
      const sx = uy*rz - uz*ry, sy = uz*rx - ux*rz, sz = ux*ry - uy*rx;

      const rw = 13, rh = 8.5, depth = 2.8;
      const GR = 4, GC = 5;

      const g: { x: number; y: number; sc: number }[][] = [];
      for (let r = 0; r <= GR; r++) {
        const u = (r/GR)*2-1;
        const row: { x: number; y: number; sc: number }[] = [];
        for (let c = 0; c <= GC; c++) {
          const v = (c/GC)*2-1;
          const curve = (u*u + v*v) * -depth;
          const pp = proj({ x: cx+rx*v*(rw/2)+sx*u*(rh/2)+ux*curve,
                            y: cy+ry*v*(rw/2)+sy*u*(rh/2)+uy*curve,
                            z: cz+rz*v*(rw/2)+sz*u*(rh/2)+uz*curve });
          row.push({ x: pp.x, y: pp.y, sc: pp.sc });
        }
        g.push(row);
      }

      // Grid mesh
      ctx.strokeStyle = 'rgba(34,197,94,0.48)';
      ctx.lineWidth = 0.85;
      for (let r = 0; r <= GR; r++) {
        ctx.beginPath(); ctx.moveTo(g[r][0].x, g[r][0].y);
        for (let c = 1; c <= GC; c++) ctx.lineTo(g[r][c].x, g[r][c].y);
        ctx.stroke();
      }
      for (let c = 0; c <= GC; c++) {
        ctx.beginPath(); ctx.moveTo(g[0][c].x, g[0][c].y);
        for (let r = 1; r <= GR; r++) ctx.lineTo(g[r][c].x, g[r][c].y);
        ctx.stroke();
      }

      // Outer border (glowing green)
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1.4;
      ctx.shadowBlur = 5; ctx.shadowColor = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(g[0][0].x, g[0][0].y);
      ctx.lineTo(g[0][GC].x, g[0][GC].y);
      ctx.lineTo(g[GR][GC].x, g[GR][GC].y);
      ctx.lineTo(g[GR][0].x, g[GR][0].y);
      ctx.closePath(); ctx.stroke();
      ctx.shadowBlur = 0;

      // Feed horn + sensor
      const fL = 9;
      const horn   = proj({ x: cx+ux*fL, y: cy+uy*fL, z: cz+uz*fL });
      const center = proj({ x: cx, y: cy, z: cz });
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(center.x, center.y); ctx.lineTo(horn.x, horn.y); ctx.stroke();
      ctx.fillStyle = '#050505'; ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 1.2;
      ctx.shadowBlur = 8; ctx.shadowColor = '#22c55e';
      ctx.beginPath(); ctx.arc(horn.x, horn.y, 3.5*horn.sc, 0, Math.PI*2);
      ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      // Mounting pole from rooftop
      const roof = proj({ x: cx, y: hPos.y, z: cz });
      ctx.strokeStyle = 'rgba(185,195,205,0.70)';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(roof.x, roof.y); ctx.lineTo(center.x, center.y); ctx.stroke();

      // Label
      ctx.textAlign = 'center';
      ctx.fillStyle = '#22c55e';
      ctx.font = `bold ${Math.round(7*center.sc)}px Cairo`;
      ctx.shadowBlur = 5; ctx.shadowColor = '#000';
      ctx.fillText('LITEBEAM M5', center.x, center.y - 14*center.sc);
      ctx.shadowBlur = 0;
    };

    // ───────────────────────────────────────────────────────────
    //  DRAW: SUBSCRIBER HOUSE WIREFRAME
    // ───────────────────────────────────────────────────────────

    const drawHouse = (house: typeof HOUSES[0], projTip: ReturnType<typeof proj>) => {
      const { pos, color, label } = house;
      const ph = proj(pos);
      const sc = ph.sc;

      // Dashed signal beam line: tower tip → house receiver
      ctx.setLineDash([3, 6]);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = 'rgba(212,175,55,0.18)';
      ctx.beginPath(); ctx.moveTo(projTip.x, projTip.y); ctx.lineTo(ph.x, ph.y - 22*sc); ctx.stroke();
      ctx.setLineDash([]);

      // House wireframe
      const hs = 10 * sc;
      const hp: Point3D[] = [
        { x: pos.x-hs, y: pos.y,       z: pos.z-hs },
        { x: pos.x+hs, y: pos.y,       z: pos.z-hs },
        { x: pos.x+hs, y: pos.y,       z: pos.z+hs },
        { x: pos.x-hs, y: pos.y,       z: pos.z+hs },
        { x: pos.x-hs, y: pos.y-hs*1.3,z: pos.z-hs },
        { x: pos.x+hs, y: pos.y-hs*1.3,z: pos.z-hs },
        { x: pos.x+hs, y: pos.y-hs*1.3,z: pos.z+hs },
        { x: pos.x-hs, y: pos.y-hs*1.3,z: pos.z+hs },
      ];
      const hpP = hp.map(p => proj(p));

      ctx.lineWidth = 1.0;
      ctx.strokeStyle = '#2a2a2a';
      ctx.beginPath(); ctx.moveTo(hpP[0].x, hpP[0].y);
      for (let i=1;i<4;i++) ctx.lineTo(hpP[i].x, hpP[i].y);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hpP[4].x, hpP[4].y);
      for (let i=5;i<8;i++) ctx.lineTo(hpP[i].x, hpP[i].y);
      ctx.closePath(); ctx.stroke();
      for (let i=0;i<4;i++) {
        ctx.beginPath(); ctx.moveTo(hpP[i].x, hpP[i].y);
        ctx.lineTo(hpP[i+4].x, hpP[i+4].y); ctx.stroke();
      }
      // Roof
      const rpk = proj({ x: pos.x, y: pos.y - hs*2.2, z: pos.z });
      ctx.strokeStyle = 'rgba(90,95,105,0.42)';
      for (let i=4;i<8;i++) {
        ctx.beginPath(); ctx.moveTo(hpP[i].x, hpP[i].y); ctx.lineTo(rpk.x, rpk.y); ctx.stroke();
      }

      // Subscriber label
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(9*sc)}px Cairo`;
      ctx.shadowBlur = 4; ctx.shadowColor = '#000';
      ctx.fillText(label, hpP[2].x, hpP[2].y + 12*sc);
      ctx.shadowBlur = 0;
    };

    // ───────────────────────────────────────────────────────────
    //  DRAW: HUD CALLOUT CARD
    // ───────────────────────────────────────────────────────────

    const drawHUD = (x: number, y: number, title: string, details: string[], color: string, alpha: number) => {
      if (alpha <= 0.02) return;
      ctx.save(); ctx.globalAlpha = alpha;
      const bW = 200, bH = 46 + details.length * 14;
      const left = x > W * 0.58;
      const px = left ? x - bW - 28 : x + 28;
      const py = y - bH/2;

      // Pointer line
      ctx.strokeStyle = color; ctx.lineWidth = 1;
      ctx.setLineDash([2,3]);
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(left ? px+bW : px, py+bH/2); ctx.stroke();
      ctx.setLineDash([]);

      // Target dot
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI*2); ctx.stroke();

      // Card background
      ctx.fillStyle = 'rgba(3,4,6,0.90)';
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1.2;
      ctx.shadowBlur = 20; ctx.shadowColor = 'rgba(0,0,0,0.65)';
      const r = 9;
      ctx.beginPath();
      ctx.moveTo(px+r,py); ctx.lineTo(px+bW-r,py);
      ctx.quadraticCurveTo(px+bW,py,px+bW,py+r);
      ctx.lineTo(px+bW,py+bH-r);
      ctx.quadraticCurveTo(px+bW,py+bH,px+bW-r,py+bH);
      ctx.lineTo(px+r,py+bH);
      ctx.quadraticCurveTo(px,py+bH,px,py+bH-r);
      ctx.lineTo(px,py+r);
      ctx.quadraticCurveTo(px,py,px+r,py); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      // Accent strip
      ctx.strokeStyle = color; ctx.lineWidth = 3.8;
      const stripX = left ? px+bW : px;
      ctx.beginPath(); ctx.moveTo(stripX, py+5); ctx.lineTo(stripX, py+bH-5); ctx.stroke();

      // Text
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11.5px Cairo';
      ctx.fillText(title, px+bW-14, py+20);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(px+8, py+25); ctx.lineTo(px+bW-8, py+25); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.font = '9.5px Cairo';
      details.forEach((l, i) => ctx.fillText(l, px+bW-14, py+38+i*14));
      ctx.restore();
    };

    // Glow ring around a 3D point
    const glowRing = (p: Point3D, size: number, color: string) => {
      const pp = proj(p);
      const t = Date.now() * 0.002;
      const sz = size * pp.sc * (1 + Math.sin(t)*0.2);
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = 1.3;
      ctx.shadowBlur = 14; ctx.shadowColor = color;
      ctx.beginPath(); ctx.arc(pp.x, pp.y, sz, 0, Math.PI*2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 0.8; ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(pp.x, pp.y, size*0.48*pp.sc, 0, Math.PI*2); ctx.stroke();
      ctx.restore();
    };

    // ───────────────────────────────────────────────────────────
    //  RENDER LOOP
    // ───────────────────────────────────────────────────────────

    const render = () => {
      ctx.clearRect(0, 0, W, H);

      let sp = scrollProgressRef.current;
      if (typeof sp !== 'number' || isNaN(sp)) sp = 0;
      sp = Math.max(0, Math.min(1, sp));

      // Camera path interpolation
      let tP = -14, tY = 30, tZ = 1.0, tFX = 0, tFY = -5, tFZ = 0;
      let aIntro = 0, aTower = 0, aReceiver = 0, aUptime = 0;

      if (sp < 0.22) {
        const t = sp / 0.22;
        tP = -14 - t*3; tY = 30 + t*45; tZ = 1.0;
        aIntro = 1 - t;
      } else if (sp < 0.50) {
        const t = (sp-0.22)/0.28;
        tP = -17 + t*12; tY = 75 + t*145; tZ = 1.0 + t*1.6;
        tFY = -5 - t*90;
        aTower = Math.max(0, Math.min(1, t<0.5 ? t*2 : (1-t)*2));
      } else if (sp < 0.80) {
        const t = (sp-0.50)/0.30;
        tP = -5 - t*16; tY = 220 + t*80; tZ = 2.6 - t*0.65;
        tFX = -t*100; tFY = -95 + t*145; tFZ = -t*35;
        aReceiver = Math.max(0, Math.min(1, t<0.5 ? t*2 : (1-t)*2));
      } else {
        const t = (sp-0.80)/0.20;
        tP = -21 + t*6; tY = 300 + t*90; tZ = 1.95 - t*1.1;
        tFX = -100 + t*100; tFY = 50 - t*55; tFZ = -35 + t*35;
        aUptime = t;
      }

      const L = (a: number, b: number) => a + (b-a)*0.05;
      pitch.current  = L(pitch.current||0,  tP);
      yaw.current    = L(yaw.current||0,    tY);
      zoom.current   = L(zoom.current||1,   tZ);
      focusX.current = L(focusX.current||0, tFX);
      focusY.current = L(focusY.current||0, tFY);
      focusZ.current = L(focusZ.current||0, tFZ);

      const pV = pitch.current || -14;
      const yV = yaw.current   || 30;

      // ── Ground Grid ─────────────────────────────────────────
      const GN = 9, GS = 30, halfG = ((GN-1)*GS)/2;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < GN; i++) {
        const xO = -halfG + i*GS;
        const zO = -halfG + i*GS;
        const r1 = rot({ x:xO, y:112, z:-halfG }, pV, yV);
        const r2 = rot({ x:xO, y:112, z: halfG }, pV, yV);
        const r3 = rot({ x:-halfG, y:112, z:zO }, pV, yV);
        const r4 = rot({ x: halfG, y:112, z:zO }, pV, yV);
        const a1 = Math.max(0, 0.10*(1-r1.z/300));
        const a2 = Math.max(0, 0.10*(1-r3.z/300));
        ctx.strokeStyle = `rgba(212,175,55,${a1})`;
        const p1=proj(r1), p2=proj(r2);
        ctx.beginPath(); ctx.moveTo(p1.x,p1.y); ctx.lineTo(p2.x,p2.y); ctx.stroke();
        ctx.strokeStyle = `rgba(212,175,55,${a2})`;
        const p3=proj(r3), p4=proj(r4);
        ctx.beginPath(); ctx.moveTo(p3.x,p3.y); ctx.lineTo(p4.x,p4.y); ctx.stroke();
      }

      // ── Tower ───────────────────────────────────────────────
      drawTower();

      // ── Sector Antennas (3 sectors at L5 equipment deck) ────
      const sectorY = LEVELS[5].y;
      drawSector(sectorY,   0, aTower);
      drawSector(sectorY, 120, aTower);
      drawSector(sectorY, 240, aTower);

      // ── PowerBeam Dishes (at L4, pointing to houses 0 & 1) ──
      const pbY = LEVELS[4].y;
      drawPowerBeam(pbY, HOUSES[0].pos, aTower*0.7);
      drawPowerBeam(pbY, HOUSES[1].pos, aTower*0.7);

      // ── Signal Rings from tower tip ─────────────────────────
      wave1.current += 1.2; if (wave1.current > 120) wave1.current = 0;
      wave2.current += 1.2; if (wave2.current > 120) wave2.current = 0;
      wave3.current += 1.2; if (wave3.current > 120) wave3.current = 0;
      [wave1.current, wave2.current, wave3.current].forEach(wr => {
        if (wr <= 0) return;
        const alpha = Math.max(0, 0.65*(1-wr/120));
        ctx.strokeStyle = `rgba(212,175,55,${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const a = (i/24)*Math.PI*2;
          const p = proj({ x: TIP.x + Math.cos(a)*wr, y: TIP.y, z: TIP.z + Math.sin(a)*wr });
          if (i===0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      });

      // ── Subscriber houses + LiteBeam receivers ──────────────
      const projTip = proj(TIP);
      HOUSES.forEach(h => {
        drawHouse(h, projTip);
        drawLiteBeam(h.pos);
      });

      // ── Data Packets flying tower → houses ──────────────────
      packets.current.forEach(pkt => {
        pkt.progress += pkt.speed;
        if (pkt.progress >= 1.0) pkt.progress = 0;
        const hse = HOUSES[pkt.houseIdx];
        const dest = { x: hse.pos.x, y: hse.pos.y-22, z: hse.pos.z };
        const p3 = {
          x: TIP.x*(1-pkt.progress) + dest.x*pkt.progress,
          y: TIP.y*(1-pkt.progress) + dest.y*pkt.progress,
          z: TIP.z*(1-pkt.progress) + dest.z*pkt.progress,
        };
        const pp = proj(p3);
        const sc = Math.max(0.2, pp.sc);
        ctx.shadowBlur = 12; ctx.shadowColor = hse.color;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(pp.x, pp.y, 3.2*sc, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = hse.color;
        ctx.beginPath(); ctx.arc(pp.x, pp.y, 1.8*sc, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
      });

      // ── Tower tip beacon (glowing gold ball) ─────────────────
      ctx.shadowBlur = 22; ctx.shadowColor = '#d4af37';
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(projTip.x, projTip.y, 7*projTip.sc, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(projTip.x, projTip.y, 4*projTip.sc, 0, Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0;

      // ── RED AVIATION BLINKING LIGHT ──────────────────────────
      const blinkOn = Math.floor(Date.now() / 600) % 2 === 0;
      if (blinkOn) {
        ctx.shadowBlur = 20; ctx.shadowColor = '#ff2222';
        ctx.fillStyle = '#ff3333';
        ctx.beginPath(); ctx.arc(projTip.x, projTip.y - 9*projTip.sc, 3.8*projTip.sc, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      // ── HUD CALLOUTS ──────────────────────────────────────────

      // Intro: tower overview
      if (aIntro > 0.02) {
        drawHUD(projTip.x, projTip.y,
          'برج البث الرئيسي — الغزلانية',
          ['هيكل شبكي معدني متعدد المستويات', 'تغطية لاسلكية 360° بدون انقطاع'],
          '#d4af37', aIntro);
      }

      // Tower tech: sectors + PowerBeams
      if (aTower > 0.02) {
        const sProj = proj({ x: 0, y: sectorY, z: 0 });
        glowRing({ x: 0, y: sectorY, z: 0 }, 14, '#d4af37');
        drawHUD(sProj.x, sProj.y,
          'هوائيات السكتر القطاعية (Sectors)',
          ['3 لوحات بث بزاوية 120° لكل قطاع', 'تغطية عريضة وسعة بيانات عالية'],
          '#d4af37', aTower);
        const pbProj = proj({ x: 0, y: pbY, z: 0 });
        glowRing({ x: 0, y: pbY, z: 0 }, 11, '#ffffff');
        drawHUD(pbProj.x, pbProj.y,
          'صحون PowerBeam المحورية',
          ['توجيه دقيق نحو المشتركين البعيدين', 'كسب إشارة عالٍ ومقاومة للتشويش'],
          '#fff', Math.max(0, aTower - 0.1));
      }

      // Receiver: LiteBeam M5
      if (aReceiver > 0.02) {
        const hPos = HOUSES[0].pos;
        const rProj = proj({ x: hPos.x, y: hPos.y-24, z: hPos.z });
        glowRing({ x: hPos.x, y: hPos.y-24, z: hPos.z }, 13, '#22c55e');
        drawHUD(rProj.x, rProj.y,
          'جهاز استقبال LiteBeam M5',
          ['شبكة عاكسة منحنية عالية التركيز', 'إشارة ثابتة: −55 dBm (ممتازة)', 'موجه آلياً نحو أقرب برج بث'],
          '#22c55e', aReceiver);
      }

      // Uptime: solar/battery
      if (aUptime > 0.02) {
        const bProj = proj({ x: 0, y: 85, z: 0 });
        glowRing({ x: 0, y: 85, z: 0 }, 19, '#d4af37');
        drawHUD(bProj.x, bProj.y,
          'نظام الطاقة الشمسية والبديلة',
          ['بطاريات شمسية سعة 24 ساعة كاملة', 'استقلالية تامة عن شبكة الكهرباء', 'بث مستمر 24/7 دون توقف'],
          '#d4af37', aUptime);
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full min-h-[350px] flex items-center justify-center relative select-none"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
