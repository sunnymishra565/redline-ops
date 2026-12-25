// REDLINE OPS — 3D Textured First-Person Tactical Battle Royale FPS
// Zero external dependencies. Runs at 60 FPS on desktop & mobile.
(() => {
  'use strict';

  const pokiCall = (fn, ...args) => {
    try {
      if (window.PokiSDK && typeof window.PokiSDK[fn] === 'function') {
        return window.PokiSDK[fn](...args);
      }
    } catch (_) {}
    return undefined;
  };

  // --- Weapons (Valorant / PUBG inspired stats) ---
  const WEAPONS = [
    {
      id: 0, name: 'PHANTOM-7', short: 'RIFLE',
      damage: 28, hsMult: 2.35, rate: 0.105, auto: true,
      mag: 30, reserveInit: 120, reloadTime: 1.55,
      spreadBase: 0.012, spreadMove: 0.036, spreadAds: 0.004,
      recoilPitch: 0.024, recoilKick: 12, zoomFov: 0.72, speedMult: 1.0,
      range: 26, color: '#ff4655', sniperScope: false
    },
    {
      id: 1, name: 'APEX-50', short: 'SNIPER',
      damage: 88, hsMult: 2.6, rate: 1.05, auto: false,
      mag: 5, reserveInit: 25, reloadTime: 2.15,
      spreadBase: 0.025, spreadMove: 0.075, spreadAds: 0.0005,
      recoilPitch: 0.085, recoilKick: 28, zoomFov: 0.34, speedMult: 0.88,
      range: 34, color: '#f5b942', sniperScope: true
    },
    {
      id: 2, name: 'VIPER-SMG', short: 'SMG',
      damage: 19, hsMult: 2.0, rate: 0.068, auto: true,
      mag: 36, reserveInit: 144, reloadTime: 1.25,
      spreadBase: 0.022, spreadMove: 0.044, spreadAds: 0.011,
      recoilPitch: 0.016, recoilKick: 9, zoomFov: 0.82, speedMult: 1.12,
      range: 18, color: '#22d3ee', sniperScope: false
    }
  ];

  // --- Map Palettes & Layouts (32 x 32 Tactical Arenas) ---
  const MAP_SIZE = 32;
  const MAP_THEMES = {
    dust: {
      name: 'DUST SITE',
      skyTop: '#3b82b6', skyMid: '#8ecae6', skyBot: '#f5d9a8',
      fog: [232, 206, 168],
      floorNear: '#d7b98e', floorFar: '#b99364',
      wall1: ['#d8c3a2', '#b99f7a', '#8c7250'], // sandstone brick
      wall2: ['#efe3cf', '#cbb697', '#9b8362'], // painted site wall
      wall3: ['#1e6b85', '#155166', '#0d3645'], // teal container
      wall4: ['#b87e42', '#94612f', '#5e3c1b'], // wooden crate
      wall5: ['#64748b', '#475569', '#f5b942'], // hazard concrete
      accent: '#ff4655', sunColor: '#fff5d1',
      skyline: 'rgba(130, 108, 86, 0.36)',
      isNight: false
    },
    cargo: {
      name: 'CARGO BAY',
      skyTop: '#4a5d73', skyMid: '#8598ad', skyBot: '#cbd5e1',
      fog: [175, 190, 206],
      floorNear: '#6d7885', floorFar: '#505963',
      wall1: ['#475569', '#334155', '#1e293b'],
      wall2: ['#b9382c', '#922a20', '#5e1a14'], // red container
      wall3: ['#1d4ed8', '#1e40af', '#172554'], // blue container
      wall4: ['#c58b38', '#9c6c27', '#664516'], // cargo crate
      wall5: ['#eab308', '#a16207', '#1e293b'], // hazard pylon
      accent: '#f5b942', sunColor: '#e2e8f0',
      skyline: 'rgba(55, 68, 84, 0.45)',
      isNight: false
    },
    night: {
      name: 'NIGHT OPS',
      skyTop: '#0b1026', skyMid: '#1b264f', skyBot: '#3c2a5d',
      fog: [28, 30, 58],
      floorNear: '#272c44', floorFar: '#191d30',
      wall1: ['#2c3350', '#1f243b', '#22d3ee'],
      wall2: ['#3a3158', '#261f3d', '#ff4655'],
      wall3: ['#145369', '#0e3747', '#38bdf8'],
      wall4: ['#6b4f3a', '#4a3525', '#fbbf24'],
      wall5: ['#334155', '#1e293b', '#f43f5e'],
      accent: '#22d3ee', sunColor: '#e0f2fe',
      skyline: 'rgba(10, 12, 28, 0.72)',
      isNight: true
    }
  };

  function buildMapGrid(mapId) {
    const g = Array.from({ length: MAP_SIZE }, () => new Uint8Array(MAP_SIZE));
    const set = (x, y, v) => {
      if (x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE) g[y][x] = v;
    };
    const rect = (x, y, w, h, v) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, v);
    };

    // Fortified outer walls
    for (let i = 0; i < MAP_SIZE; i++) {
      set(i, 0, 1); set(i, MAP_SIZE - 1, 1);
      set(0, i, 1); set(MAP_SIZE - 1, i, 1);
    }

    if (mapId === 'cargo') {
      // PUBG Georgopol style container rows + central open cross
      rect(4, 4, 5, 2, 3); rect(11, 4, 5, 2, 2); rect(19, 4, 5, 2, 3);
      rect(4, 9, 2, 5, 2); rect(26, 9, 2, 5, 3);
      rect(9, 10, 4, 2, 3); rect(19, 10, 4, 2, 2);
      rect(14, 14, 4, 4, 4); // center cargo stack
      rect(9, 20, 4, 2, 2); rect(19, 20, 4, 2, 3);
      rect(4, 19, 2, 5, 3); rect(26, 19, 2, 5, 2);
      rect(6, 26, 5, 2, 2); rect(14, 25, 4, 2, 4); rect(21, 26, 5, 2, 3);
      set(15, 7, 5); set(16, 7, 5); set(15, 23, 5); set(16, 23, 5);
      set(7, 15, 5); set(24, 15, 5);
    } else if (mapId === 'night') {
      // Valorant Split / Neon plaza style symmetrical alleys & mid pillar
      rect(5, 5, 4, 4, 1); rect(23, 5, 4, 4, 1);
      rect(5, 23, 4, 4, 1); rect(23, 23, 4, 4, 1);
      rect(13, 5, 6, 2, 2); rect(13, 25, 6, 2, 2);
      rect(5, 13, 2, 6, 3); rect(25, 13, 2, 6, 3);
      rect(12, 12, 2, 2, 5); rect(18, 12, 2, 2, 5);
      rect(12, 18, 2, 2, 5); rect(18, 18, 2, 2, 5);
      set(15, 15, 4); set(16, 16, 4);
      set(10, 9, 4); set(21, 9, 4); set(10, 22, 4); set(21, 22, 4);
    } else {
      // Dust Site (Valorant Bind / Dust 2 iconic mid & bomb sites!)
      rect(5, 5, 3, 4, 2); rect(24, 5, 3, 4, 2);
      rect(5, 23, 3, 4, 2); rect(24, 23, 3, 4, 2);
      // Mid double doors / arches
      rect(11, 10, 3, 2, 1); rect(18, 10, 3, 2, 1);
      rect(11, 20, 3, 2, 1); rect(18, 20, 3, 2, 1);
      // Side teal containers
      rect(6, 14, 2, 4, 3); rect(24, 14, 2, 4, 3);
      // Center bomb site crates
      rect(14, 14, 2, 2, 4); set(17, 17, 4); set(17, 14, 5); set(14, 17, 5);
      // Tactical cover boxes
      set(10, 6, 4); set(21, 6, 4); set(10, 25, 4); set(21, 25, 4);
      set(15, 6, 5); set(16, 25, 5);
    }
    return g;
  }

  // --- Procedural 128x128 High-Detail Architectural Textures ---
  const TEX_SIZE = 128;
  let textures = {};

  function generateTextures(mapId) {
    const pal = MAP_THEMES[mapId] || MAP_THEMES.dust;
    textures = {};

    // Deterministic pseudo-random helper so weathering looks crisp & repeatable
    let seed = mapId === 'cargo' ? 42 : mapId === 'night' ? 99 : 17;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const addGrain = (g, count, alpha = 0.06, dark = true) => {
      for (let i = 0; i < count; i++) {
        g.fillStyle = dark
          ? `rgba(15,12,10,${(rand() * alpha).toFixed(3)})`
          : `rgba(255,250,240,${(rand() * alpha).toFixed(3)})`;
        g.fillRect(Math.floor(rand() * TEX_SIZE), Math.floor(rand() * TEX_SIZE), 1 + Math.floor(rand() * 3), 1 + Math.floor(rand() * 2));
      }
    };

    const addEdgeAO = (g) => {
      // Corner ambient occlusion vertical shading + grounded base dirt skirt
      const lg = g.createLinearGradient(0, 0, 14, 0);
      lg.addColorStop(0, 'rgba(0,0,0,0.28)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lg; g.fillRect(0, 0, 14, TEX_SIZE);
      const rg = g.createLinearGradient(TEX_SIZE - 14, 0, TEX_SIZE, 0);
      rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.28)');
      g.fillStyle = rg; g.fillRect(TEX_SIZE - 14, 0, 14, TEX_SIZE);
      const bg = g.createLinearGradient(0, TEX_SIZE - 26, 0, TEX_SIZE);
      bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(1, 'rgba(18,14,10,0.42)');
      g.fillStyle = bg; g.fillRect(0, TEX_SIZE - 26, TEX_SIZE, 26);
    };

    const makeCanvas = (drawFn) => {
      const c = document.createElement('canvas');
      c.width = TEX_SIZE;
      c.height = TEX_SIZE;
      const g = c.getContext('2d');
      drawFn(g);
      return c;
    };

    // 1: Fortified Masonry / Sandstone / Night Office Facade
    textures[1] = makeCanvas((g) => {
      const [c1, c2, c3] = pal.wall1;
      g.fillStyle = c1; g.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

      // Individual staggered bricks with subtle per-brick tone variation + top bevel
      const bh = 16, bw = 32;
      for (let y = 14; y < TEX_SIZE - 14; y += bh) {
        const off = ((y - 14) / bh) % 2 === 0 ? 0 : 16;
        for (let x = -16 + off; x < TEX_SIZE; x += bw) {
          g.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${(0.04 + rand() * 0.08).toFixed(3)})` : `rgba(0,0,0,${(0.04 + rand() * 0.09).toFixed(3)})`;
          g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
          g.fillStyle = 'rgba(255,255,255,0.14)';
          g.fillRect(x + 1, y + 1, bw - 2, 2);
          g.fillStyle = c2;
          g.fillRect(x, y + bh - 2, bw, 2);
          g.fillRect(x, y, 2, bh);
        }
      }

      // Overhanging roof parapet coping stone + shadow
      g.fillStyle = c3; g.fillRect(0, 0, TEX_SIZE, 11);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(0, 0, TEX_SIZE, 3);
      g.fillStyle = 'rgba(0,0,0,0.26)'; g.fillRect(0, 11, TEX_SIZE, 5);

      // Architectural window slits / lit windows
      if (pal.isNight) {
        g.fillStyle = '#22d3ee'; g.fillRect(0, 12, TEX_SIZE, 2);
        for (const wx of [18, 72]) {
          for (const wy of [28, 66]) {
            g.fillStyle = '#070b14'; g.fillRect(wx, wy, 36, 26);
            g.fillStyle = rand() > 0.25 ? '#fde68a' : '#38bdf8';
            g.globalAlpha = 0.85; g.fillRect(wx + 3, wy + 3, 13, 20); g.fillRect(wx + 20, wy + 3, 13, 20);
            g.globalAlpha = 1;
          }
        }
      } else {
        // Subtle recessed arched courtyard niche
        g.fillStyle = 'rgba(30,22,16,0.28)';
        g.fillRect(50, 32, 28, 34);
        g.beginPath(); g.arc(64, 34, 14, Math.PI, 0); g.fill();
        g.fillStyle = 'rgba(15,10,8,0.42)';
        g.fillRect(55, 36, 18, 28);
        g.fillStyle = c3; g.fillRect(46, 65, 36, 5); // stone sill
      }

      // Vertical rain-streak weathering
      for (let i = 0; i < 6; i++) {
        g.fillStyle = 'rgba(25,18,12,0.06)';
        g.fillRect(Math.floor(rand() * TEX_SIZE), 12, 3 + Math.floor(rand() * 4), 45 + Math.floor(rand() * 60));
      }
      // Heavy grounded stone plinth
      g.fillStyle = c3; g.fillRect(0, TEX_SIZE - 16, TEX_SIZE, 16);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, TEX_SIZE - 16, TEX_SIZE, 2);
      addGrain(g, 380, 0.08, true);
      addGrain(g, 160, 0.06, false);
      addEdgeAO(g);
    });

    // 2: Painted Tactical Site Compound Wall (Pilasters + Vent + Stencil)
    textures[2] = makeCanvas((g) => {
      const [c1, c2, c3] = pal.wall2;
      g.fillStyle = c1; g.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
      // Lower wainscot concrete panel
      g.fillStyle = c2; g.fillRect(0, 82, TEX_SIZE, 46);
      // Bold painted Valorant-style horizontal tactical band
      g.fillStyle = pal.accent; g.fillRect(0, 74, TEX_SIZE, 10);
      g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(0, 84, TEX_SIZE, 3);
      // Upper coping beam & concrete pilasters
      g.fillStyle = c3; g.fillRect(0, 0, TEX_SIZE, 9);
      g.fillRect(0, 0, 10, TEX_SIZE);
      g.fillRect(TEX_SIZE - 10, 0, 10, TEX_SIZE);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(10, 0, 2, TEX_SIZE);

      // Recessed louver air vent grille
      g.fillStyle = 'rgba(0,0,0,0.34)'; g.fillRect(22, 24, 34, 24);
      g.fillStyle = '#334155';
      for (let vy = 26; vy < 47; vy += 5) g.fillRect(24, vy, 30, 3);

      // Crisp stenciled SITE A / Sector marker plaque
      g.fillStyle = pal.isNight ? '#0f172a' : 'rgba(255,255,255,0.78)';
      g.fillRect(68, 22, 42, 34);
      g.strokeStyle = c3; g.lineWidth = 2; g.strokeRect(68, 22, 42, 34);
      g.fillStyle = pal.isNight ? '#ff4655' : pal.accent;
      g.font = '900 22px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(mapId === 'cargo' ? 'B' : 'A', 89, 40);

      // Concrete panel expansion joints on lower half
      g.fillStyle = 'rgba(0,0,0,0.20)';
      g.fillRect(63, 84, 2, 44);
      g.fillRect(10, 108, TEX_SIZE - 20, 2);

      // Subtle plaster hair cracks
      g.strokeStyle = 'rgba(20,15,10,0.16)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(42, 88); g.lineTo(48, 100); g.lineTo(45, 112); g.stroke();
      addGrain(g, 340, 0.07, true);
      addGrain(g, 140, 0.05, false);
      addEdgeAO(g);
    });

    // 3: Realistic Industrial Corrugated Shipping Container
    textures[3] = makeCanvas((g) => {
      const [c1, c2, c3] = pal.wall3;
      g.fillStyle = c1; g.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

      // 3D-shaded corrugated steel vertical ribs
      for (let x = 10; x < TEX_SIZE - 10; x += 12) {
        const rg = g.createLinearGradient(x, 0, x + 12, 0);
        rg.addColorStop(0, 'rgba(255,255,255,0.18)');
        rg.addColorStop(0.32, c1);
        rg.addColorStop(0.55, c2);
        rg.addColorStop(0.85, c3);
        rg.addColorStop(1, 'rgba(0,0,0,0.28)');
        g.fillStyle = rg;
        g.fillRect(x, 10, 12, TEX_SIZE - 20);
      }

      // Heavy welded steel perimeter frame + corner casting blocks
      g.fillStyle = c3;
      g.fillRect(0, 0, TEX_SIZE, 10); g.fillRect(0, TEX_SIZE - 10, TEX_SIZE, 10);
      g.fillRect(0, 0, 10, TEX_SIZE); g.fillRect(TEX_SIZE - 10, 0, 10, TEX_SIZE);
      g.fillStyle = '#0f172a';
      for (const [cx, cy] of [[0,0],[116,0],[0,116],[116,116]]) {
        g.fillRect(cx, cy, 12, 12);
        g.fillStyle = '#64748b'; g.fillRect(cx + 4, cy + 4, 4, 4); g.fillStyle = '#0f172a';
      }

      // Vertical steel locking bars & latches
      for (const lx of [52, 74]) {
        g.fillStyle = '#94a3b8'; g.fillRect(lx, 12, 3, TEX_SIZE - 24);
        g.fillStyle = '#0f172a'; g.fillRect(lx - 2, 78, 7, 12);
      }

      // Subtle rust wear streaks along bottom & top seam
      for (let i = 0; i < 16; i++) {
        g.fillStyle = 'rgba(130, 52, 18, 0.28)';
        g.fillRect(10 + Math.floor(rand() * 104), rand() > 0.5 ? 10 : TEX_SIZE - 22, 3 + Math.floor(rand() * 5), 6 + Math.floor(rand() * 10));
      }

      // Industrial shipping stencil mark
      g.fillStyle = 'rgba(255,255,255,0.72)';
      g.fillRect(18, 22, 28, 12);
      g.fillStyle = c3;
      g.font = '900 8px monospace';
      g.fillText('SZ-04', 20, 31);
      addGrain(g, 240, 0.06, true);
      addEdgeAO(g);
    });

    // 4: Realistic Military Wooden Supply Crate
    textures[4] = makeCanvas((g) => {
      const [c1, c2, c3] = pal.wall4;
      g.fillStyle = c1; g.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

      // Horizontal wood planks with subtle grain fibers & seam shadows
      for (let y = 12; y < TEX_SIZE - 12; y += 15) {
        g.fillStyle = rand() > 0.5 ? 'rgba(255,235,200,0.12)' : 'rgba(60,30,10,0.12)';
        g.fillRect(12, y, TEX_SIZE - 24, 15);
        g.fillStyle = 'rgba(40,20,8,0.16)';
        for (let gy = 0; gy < 3; gy++) g.fillRect(12, y + 3 + gy * 4, TEX_SIZE - 24, 1);
        g.fillStyle = c3; g.fillRect(12, y + 13, TEX_SIZE - 24, 2);
      }

      // Chunky diagonal cross-bracing beam with drop shadow
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 14;
      g.beginPath(); g.moveTo(14, 16); g.lineTo(116, 118); g.stroke();
      g.strokeStyle = c2; g.lineWidth = 12;
      g.beginPath(); g.moveTo(12, 12); g.lineTo(116, 116); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(12, 8); g.lineTo(116, 112); g.stroke();

      // Perimeter heavy timber frame
      g.fillStyle = c3;
      g.fillRect(0, 0, TEX_SIZE, 13); g.fillRect(0, TEX_SIZE - 13, TEX_SIZE, 13);
      g.fillRect(0, 0, 13, TEX_SIZE); g.fillRect(TEX_SIZE - 13, 0, 13, TEX_SIZE);

      // Steel corner reinforcement brackets & rivets
      g.fillStyle = '#334155';
      for (const [cx, cy] of [[0,0],[112,0],[0,112],[112,112]]) {
        g.fillRect(cx, cy, 16, 16);
        g.fillStyle = '#94a3b8';
        g.fillRect(cx + 3, cy + 3, 3, 3); g.fillRect(cx + 10, cy + 10, 3, 3);
        g.fillStyle = '#334155';
      }

      // Center stenciled yellow cargo badge
      g.fillStyle = '#1e293b'; g.fillRect(48, 48, 32, 32);
      g.fillStyle = '#f5b942'; g.fillRect(52, 52, 24, 24);
      g.fillStyle = '#1e293b'; g.font = '900 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('SP', 64, 65);
      addGrain(g, 260, 0.09, true);
      addEdgeAO(g);
    });

    // 5: Reinforced Concrete Tactical Pillar with Scuffed Hazard Band
    textures[5] = makeCanvas((g) => {
      const [c1, c2, c3] = pal.wall5;
      g.fillStyle = c1; g.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
      g.fillStyle = c2; g.fillRect(0, 0, TEX_SIZE, 20); g.fillRect(0, TEX_SIZE - 22, TEX_SIZE, 22);
      // Recessed vertical concrete bevel groove
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(20, 20, 4, 86); g.fillRect(104, 20, 4, 86);
      // Formwork tie holes
      g.fillStyle = '#0f172a';
      for (const [hx, hy] of [[38,34],[90,34],[38,94],[90,94]]) {
        g.beginPath(); g.arc(hx, hy, 3, 0, Math.PI * 2); g.fill();
      }
      // Bold hazard chevron caution band
      g.fillStyle = c3; g.fillRect(0, 50, TEX_SIZE, 24);
      g.fillStyle = '#0f172a';
      for (let x = -32; x < TEX_SIZE + 32; x += 28) {
        g.beginPath();
        g.moveTo(x, 74); g.lineTo(x + 14, 74); g.lineTo(x + 26, 50); g.lineTo(x + 12, 50);
        g.closePath(); g.fill();
      }
      // Scuffed wear scratches across hazard band
      for (let i = 0; i < 45; i++) {
        g.fillStyle = `rgba(100,116,139,${(0.2 + rand() * 0.4).toFixed(2)})`;
        g.fillRect(Math.floor(rand() * TEX_SIZE), 50 + Math.floor(rand() * 24), 2 + Math.floor(rand() * 5), 2);
      }
      addGrain(g, 380, 0.08, true);
      addEdgeAO(g);
    });
  }

  // --- Save Stats ---
  const SAVE_KEY = 'strikezone_save_v1';
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { wins: 0, kills: 0, hs: 0, map: 'dust' };
      const p = JSON.parse(raw);
      return {
        wins: Number(p.wins) || 0,
        kills: Number(p.kills) || 0,
        hs: Number(p.hs) || 0,
        map: MAP_THEMES[p.map] ? p.map : 'dust'
      };
    } catch (_) {
      return { wins: 0, kills: 0, hs: 0, map: 'dust' };
    }
  }
  const save = loadSave();
  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  // --- DOM References ---
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const mmCanvas = document.getElementById('minimap');
  const mmCtx = mmCanvas ? mmCanvas.getContext('2d') : null;

  const fxDamage = document.getElementById('fx-damage');
  const fxZone = document.getElementById('fx-zone');
  const fxHeal = document.getElementById('fx-heal');
  const fxDash = document.getElementById('fx-dash');

  const sniperScope = document.getElementById('sniper-scope');
  const crosshair = document.getElementById('crosshair');
  const hitmarker = document.getElementById('hitmarker');
  const lockToast = document.getElementById('lock-toast');

  const hud = document.getElementById('hud');
  const hudAlive = document.getElementById('hud-alive');
  const hudKills = document.getElementById('hud-kills');
  const zoneTimerEl = document.getElementById('zone-timer');
  const killFeed = document.getElementById('kill-feed');
  const killBanner = document.getElementById('kill-banner');
  const kbBadge = document.getElementById('kb-badge');
  const kbText = document.getElementById('kb-text');
  const kbSub = document.getElementById('kb-sub');

  const barArmor = document.getElementById('bar-armor');
  const valArmor = document.getElementById('val-armor');
  const barHp = document.getElementById('bar-hp');
  const valHp = document.getElementById('val-hp');
  const valMeds = document.getElementById('val-meds');

  const abDash = document.getElementById('ab-dash');
  const abDashCd = document.getElementById('ab-dash-cd');
  const abSmoke = document.getElementById('ab-smoke');
  const abSmokeCd = document.getElementById('ab-smoke-cd');

  const hudWeaponName = document.getElementById('hud-weapon-name');
  const hudAmmo = document.getElementById('hud-ammo');
  const hudReserve = document.getElementById('hud-reserve');
  const reloadTag = document.getElementById('reload-tag');

  const touchUi = document.getElementById('touch-ui');
  const screenStart = document.getElementById('screen-start');
  const screenPause = document.getElementById('screen-pause');
  const screenEnd = document.getElementById('screen-end');

  const stWins = document.getElementById('st-wins');
  const stKills = document.getElementById('st-kills');
  const stHs = document.getElementById('st-hs');

  const endRank = document.getElementById('end-rank');
  const endTitle = document.getElementById('end-title');
  const endSub = document.getElementById('end-sub');
  const endKills = document.getElementById('end-kills');
  const endHs = document.getElementById('end-hs');
  const endDmg = document.getElementById('end-dmg');
  const endTime = document.getElementById('end-time');

  // --- Viewport ---
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = 1;
  let depthBuf = new Float32Array(1);

  function resize() {
    viewW = Math.max(320, window.innerWidth);
    viewH = Math.max(240, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // --- Bot Roster ---
  const BOT_NAMES = ['KRONOS', 'NEXUS', 'NOVA', 'VORTEX', 'BLITZ', 'RAID', 'APEX', 'GHOST', 'TITAN', 'ECHO', 'CYBER'];
  const BOT_COLORS = ['#ef4444', '#f97316', '#ec4899', '#a855f7', '#eab308', '#f43f5e'];

  // --- Real Multi-Story Variable Wall Heights ---
  // Short crates sit below containers, containers sit below compound walls,
  // and towering buildings rise dramatically behind them!
  const WALL_HEIGHTS = { 1: 2.05, 2: 1.48, 3: 1.08, 4: 0.68, 5: 0.88 };
  const ROOF_COLORS = {
    dust:  { 1: '#b89f7c', 2: '#d5c1a3', 3: '#144c61', 4: '#8c5a2b', 5: '#475569' },
    cargo: { 1: '#334155', 2: '#7f241c', 3: '#17348f', 4: '#7d5620', 5: '#64748b' },
    night: { 1: '#1a2036', 2: '#231d38', 3: '#0c3040', 4: '#423022', 5: '#1e293b' }
  };

  // --- Match State ---
  let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'ended'
  let mapGrid = buildMapGrid(save.map);
  let time = 0;
  let matchTime = 0;

  let player = null;
  let bots = [];
  let loot = [];
  let props = [];
  let smokes = [];
  let tracers = [];
  let sparks = [];
  let casings = [];
  let corpses = [];
  let barrelSmoke = [];
  let stars = [];
  let zone = null;
  let clouds = [];
  let skyline = [];

  let kills = 0;
  let headshots = 0;
  let damageDealt = 0;
  let killStreak = 0;
  let killBannerTimer = 0;
  let hitmarkerTimer = 0;
  let damageFlash = 0;
  let healFlash = 0;
  let dashFlash = 0;
  let muzzleFlash = 0;
  let boltAnim = 0;
  let strafeTilt = 0;
  let shake = 0;
  let footstepAccum = 0;

  // Input State
  const keys = {};
  let firing = false;
  let ads = false;
  let isDragging = false;
  let dragLastX = 0;
  let dragLastY = 0;
  let pointerLocked = false;
  let isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  let joyVecX = 0, joyVecY = 0;

  function initAmbient() {
    clouds = [];
    for (let i = 0; i < 12; i++) {
      clouds.push({ x: Math.random(), y: 0.08 + Math.random() * 0.25, w: 60 + Math.random() * 110, h: 16 + Math.random() * 20, s: 0.004 + Math.random() * 0.006 });
    }
    skyline = [];
    for (let i = 0; i < 36; i++) {
      skyline.push({ w: 0.025 + Math.random() * 0.03, h: 0.05 + Math.random() * 0.14 });
    }
    stars = [];
    for (let i = 0; i < 60; i++) {
      stars.push({ x: Math.random(), y: Math.random() * 0.44, r: 0.8 + Math.random() * 1.4, tw: Math.random() * 6 });
    }
  }
  initAmbient();

  function buildProps(mapId) {
    const list = [];
    const add = (x, y, type) => {
      if (!isSolid(x, y)) list.push({ x, y, type, phase: Math.random() * 6 });
    };
    // Streetlamp / floodlight poles framing mid courtyard
    add(10.5, 13.5, 'lamp'); add(21.5, 13.5, 'lamp');
    add(10.5, 18.5, 'lamp'); add(21.5, 18.5, 'lamp');
    add(13.5, 8.5, 'lamp');  add(18.5, 23.5, 'lamp');
    // Tactical oil barrels tucked next to crates & containers
    add(13.4, 14.5, 'barrel'); add(13.4, 15.3, 'barrel_b');
    add(18.4, 17.4, 'barrel'); add(18.4, 16.6, 'barrel_b');
    add(8.6, 14.5, 'barrel');  add(23.4, 17.2, 'barrel_b');
    add(10.4, 24.4, 'barrel'); add(21.4, 7.6, 'barrel');
    // Sandbag barricades for realistic military atmosphere
    add(15.6, 12.6, 'sandbag'); add(16.4, 19.6, 'sandbag');
    add(9.5, 16.0, 'sandbag');  add(22.5, 16.0, 'sandbag');
    // Waving tactical SITE A / B banners near site centers
    add(16.5, 13.2, 'flag_a'); add(15.5, 18.8, 'flag_b');
    // Map-signature environmental landmarks (palms / steel masts / neon trees)
    if (mapId === 'dust') {
      add(3.2, 3.2, 'palm'); add(28.8, 3.2, 'palm');
      add(3.2, 28.8, 'palm'); add(28.8, 28.8, 'palm');
      add(9.2, 4.2, 'palm'); add(22.8, 27.6, 'palm');
    } else if (mapId === 'cargo') {
      add(3.2, 7.5, 'mast'); add(28.8, 7.5, 'mast');
      add(3.2, 24.5, 'mast'); add(28.8, 24.5, 'mast');
      add(12.2, 16.0, 'barrel'); add(19.8, 16.0, 'barrel_b');
    } else {
      add(3.4, 3.4, 'neon_pole'); add(28.6, 3.4, 'neon_pole');
      add(3.4, 28.6, 'neon_pole'); add(28.6, 28.6, 'neon_pole');
      add(11.5, 15.5, 'neon_pole'); add(20.5, 16.5, 'neon_pole');
    }
    return list;
  }

  function isSolid(gx, gy) {
    const x = Math.floor(gx);
    const y = Math.floor(gy);
    if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return true;
    return mapGrid[y][x] > 0;
  }

  function findOpenSpot(minDistFrom = null, minDist = 0) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const x = 2.5 + Math.random() * (MAP_SIZE - 5);
      const y = 2.5 + Math.random() * (MAP_SIZE - 5);
      if (isSolid(x, y)) continue;
      if (isSolid(x - 0.35, y) || isSolid(x + 0.35, y) || isSolid(x, y - 0.35) || isSolid(x, y + 0.35)) continue;
      if (minDistFrom && Math.hypot(x - minDistFrom.x, y - minDistFrom.y) < minDist) continue;
      return { x, y };
    }
    return { x: 16.5, y: 22.5 };
  }

  function initMatch(isMenu = false) {
    mapGrid = buildMapGrid(save.map);
    generateTextures(save.map);
    matchTime = 0;
    kills = 0;
    headshots = 0;
    damageDealt = 0;
    killStreak = 0;
    killBannerTimer = 0;
    hitmarkerTimer = 0;
    damageFlash = 0;
    healFlash = 0;
    dashFlash = 0;
    muzzleFlash = 0;
    shake = 0;
    firing = false;
    ads = false;

    const pSpot = isMenu ? { x: 16.5, y: 22.5 } : findOpenSpot();
    player = {
      x: pSpot.x, y: pSpot.y,
      angle: -Math.PI * 0.5,
      pitch: 0,
      z: 0, vz: 0,
      r: 0.30,
      hp: 100, maxHp: 100,
      armor: 50, maxArmor: 100,
      meds: 2,
      weaponIdx: 0,
      mag: WEAPONS.map(w => w.mag),
      reserve: WEAPONS.map(w => w.reserveInit),
      fireCd: 0,
      reloading: false,
      reloadTimer: 0,
      dashCd: 0,
      smokeCd: 0,
      dashVx: 0, dashVy: 0, dashTimer: 0,
      bobPhase: 0,
      bobAmp: 0,
      recoilOffset: 0,
      moving: false,
      alive: true
    };

    // Spawn 11 smart AI agents across 3 distinct tactical classes!
    const BOT_ROLES = ['assault', 'recon', 'heavy'];
    bots = [];
    for (let i = 0; i < BOT_NAMES.length; i++) {
      const sp = findOpenSpot(player, 7.5);
      const role = BOT_ROLES[i % BOT_ROLES.length];
      const maxHp = role === 'heavy' ? 140 : role === 'recon' ? 85 : 100;
      bots.push({
        id: i,
        name: BOT_NAMES[i],
        role,
        color: role === 'heavy' ? '#ea580c' : role === 'recon' ? '#eab308' : BOT_COLORS[i % BOT_COLORS.length],
        x: sp.x, y: sp.y,
        angle: Math.random() * Math.PI * 2,
        r: role === 'heavy' ? 0.36 : 0.32,
        hp: maxHp, maxHp,
        alive: true,
        stride: Math.random() * Math.PI * 2,
        fireTimer: 0.9 + Math.random() * 1.4,
        aimFlash: 0,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        strafeTimer: 1.5 + Math.random() * 2,
        hitFlash: 0,
        stagger: 0,
        muzzle: 0,
        roamX: 16 + (Math.random() - 0.5) * 14,
        roamY: 16 + (Math.random() - 0.5) * 14,
        roamTimer: 2 + Math.random() * 3,
        radarReveal: 0
      });
    }

    // Spawn glowing PUBG-style Supply Loot Crates
    loot = [];
    const lootTypes = ['med', 'armor', 'ammo', 'med', 'armor', 'ammo', 'armor', 'med'];
    for (let i = 0; i < lootTypes.length; i++) {
      const ls = findOpenSpot();
      loot.push({ x: ls.x, y: ls.y, type: lootTypes[i], alive: true, bob: Math.random() * 6 });
    }

    smokes = [];
    tracers = [];
    sparks = [];
    casings = [];
    corpses = [];
    barrelSmoke = [];
    props = buildProps(save.map);
    boltAnim = 0;
    strafeTilt = 0;

    // PUBG Shrinking Blue Zone
    zone = {
      phase: 1,
      x: 16, y: 16,
      r: 22,
      targetX: 12 + Math.random() * 8,
      targetY: 12 + Math.random() * 8,
      targetR: 13,
      timer: 22,
      shrinking: false,
      dps: 4
    };

    if (killFeed) killFeed.innerHTML = '';
    if (killBanner) killBanner.classList.add('hidden');
    if (sniperScope) sniperScope.classList.add('hidden');
    updateHUD();
  }

  // --- Collision & Line-of-Sight ---
  function moveWithCollide(ent, dx, dy) {
    const r = ent.r;
    const nx = ent.x + dx;
    if (!isSolid(nx - r, ent.y - r) && !isSolid(nx + r, ent.y - r) &&
        !isSolid(nx - r, ent.y + r) && !isSolid(nx + r, ent.y + r)) {
      ent.x = nx;
    }
    const ny = ent.y + dy;
    if (!isSolid(ent.x - r, ny - r) && !isSolid(ent.x + r, ny - r) &&
        !isSolid(ent.x - r, ny + r) && !isSolid(ent.x + r, ny + r)) {
      ent.y = ny;
    }
  }

  function hasLineOfSight(x1, y1, x2, y2, respectSmoke = true) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.05) return true;
    const steps = Math.ceil(dist / 0.22);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + dx * t;
      const sy = y1 + dy * t;
      if (isSolid(sx, sy)) return false;
      if (respectSmoke) {
        for (const sm of smokes) {
          if (Math.hypot(sx - sm.x, sy - sm.y) < sm.r * 0.88) return false;
        }
      }
    }
    return true;
  }

  // --- Shooting & Abilities ---
  function curWeapon() {
    return WEAPONS[player.weaponIdx] || WEAPONS[0];
  }

  function switchWeapon(idx) {
    if (idx < 0 || idx >= WEAPONS.length || idx === player.weaponIdx) return;
    player.weaponIdx = idx;
    player.reloading = false;
    player.reloadTimer = 0;
    player.fireCd = 0.22;
    ads = false;
    window.TacFX.playReload(true);
    updateWeaponTabs();
    updateHUD();
  }

  function startReload() {
    const w = curWeapon();
    if (player.reloading || player.mag[w.id] >= w.mag || player.reserve[w.id] <= 0) return;
    player.reloading = true;
    player.reloadTimer = w.reloadTime;
    ads = false;
    window.TacFX.playReload(false);
    updateHUD();
  }

  function triggerDash() {
    if (mode !== 'playing' || player.dashCd > 0) return;
    let mx = 0, my = 0;
    if (keys.KeyW || keys.ArrowUp) my += 1;
    if (keys.KeyS || keys.ArrowDown) my -= 1;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
    if (keys.KeyD || keys.ArrowRight) mx += 1;
    if (mx === 0 && my === 0) my = 1;
    const fx = Math.cos(player.angle), fy = Math.sin(player.angle);
    const rx = -fy, ry = fx;
    const vx = fx * my + rx * mx;
    const vy = fy * my + ry * mx;
    const l = Math.max(0.01, Math.hypot(vx, vy));
    player.dashVx = (vx / l) * 14.5;
    player.dashVy = (vy / l) * 14.5;
    player.dashTimer = 0.20;
    player.dashCd = 5.5;
    dashFlash = 0.85;
    shake = Math.max(shake, 4);
    window.TacFX.playDash();
  }

  function triggerSmoke() {
    if (mode !== 'playing' || player.smokeCd > 0) return;
    const dist = 3.8;
    let sx = player.x + Math.cos(player.angle) * dist;
    let sy = player.y + Math.sin(player.angle) * dist;
    // Pull back if throwing into a wall
    for (let d = 0.5; d <= dist; d += 0.3) {
      const tx = player.x + Math.cos(player.angle) * d;
      const ty = player.y + Math.sin(player.angle) * d;
      if (isSolid(tx, ty)) {
        sx = player.x + Math.cos(player.angle) * Math.max(0.5, d - 0.5);
        sy = player.y + Math.sin(player.angle) * Math.max(0.5, d - 0.5);
        break;
      }
    }
    smokes.push({ x: sx, y: sy, r: 0.4, maxR: 2.35, life: 11.0, maxLife: 11.0 });
    player.smokeCd = 10.0;
    window.TacFX.playSmoke();
  }

  function useMedkit() {
    if (mode !== 'playing' || player.meds <= 0 || player.hp >= player.maxHp) return;
    player.meds--;
    player.hp = Math.min(player.maxHp, player.hp + 55);
    healFlash = 0.85;
    window.TacFX.playHeal();
    updateHUD();
  }

  function fireWeapon() {
    const w = curWeapon();
    if (player.reloading || player.fireCd > 0) return;
    if (player.mag[w.id] <= 0) {
      startReload();
      return;
    }

    player.mag[w.id]--;
    player.fireCd = w.rate;
    muzzleFlash = 0.068;
    if (w.id === 1) boltAnim = 0.72;
    player.recoilOffset = Math.min(34, player.recoilOffset + w.recoilKick);
    player.pitch = Math.max(-0.42, Math.min(0.42, player.pitch + w.recoilPitch * (ads ? 0.55 : 1)));
    shake = Math.max(shake, w.id === 1 ? 10 : 3.2);
    window.TacFX.playShoot(w.id);

    // Subtle rising gun-smoke wisp from muzzle
    for (let sm = 0; sm < (w.id === 1 ? 3 : 1); sm++) {
      barrelSmoke.push({
        x: ads ? viewW * 0.5 : viewW * 0.62,
        y: ads ? viewH * 0.66 : viewH * 0.69,
        vx: -18 + (Math.random() - 0.5) * 34,
        vy: -55 - Math.random() * 45,
        r: w.id === 1 ? 16 : 9,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }

    // Eject brass shell casing!
    casings.push({
      x: viewW * 0.62, y: viewH * 0.72,
      vx: 110 + Math.random() * 80,
      vy: -180 - Math.random() * 80,
      rot: Math.random() * 6,
      life: 0.45
    });

    // Hitscan ray with realistic spread
    const spread = ads ? w.spreadAds : (player.moving ? w.spreadMove : w.spreadBase);
    const shotAngle = player.angle + (Math.random() - 0.5) * spread * 2;
    const dx = Math.cos(shotAngle);
    const dy = Math.sin(shotAngle);

    // Find wall distance first
    let wallDist = w.range;
    for (let d = 0.2; d < w.range; d += 0.14) {
      if (isSolid(player.x + dx * d, player.y + dy * d)) {
        wallDist = d;
        break;
      }
    }

    // Check closest enemy hit!
    let hitBot = null;
    let hitDist = wallDist;
    let isHeadshot = false;

    for (const b of bots) {
      if (!b.alive) continue;
      const toX = b.x - player.x;
      const toY = b.y - player.y;
      const proj = toX * dx + toY * dy;
      if (proj < 0.3 || proj > hitDist) continue;
      const perp = Math.abs(toX * -dy + toY * dx);
      if (perp <= b.r + 0.16) {
        hitDist = proj;
        hitBot = b;
        // Headshot zone: crosshair aimed cleanly in upper portion OR close center-head pitch!
        const pitchTarget = (0.28 - player.z * 0.35) / Math.max(1.2, proj);
        const pitchErr = Math.abs(player.pitch - pitchTarget);
        const tightCenter = perp <= b.r * 0.62;
        isHeadshot = (pitchErr < (ads ? 0.11 : 0.085) && tightCenter) || (player.pitch > 0.02 && player.pitch < 0.16 && tightCenter);
      }
    }

    // Visual tracer streak
    tracers.push({
      x1: player.x + dx * 0.35, y1: player.y + dy * 0.35,
      x2: player.x + dx * hitDist, y2: player.y + dy * hitDist,
      life: 0.085, color: w.id === 1 ? '#fde047' : '#fff5c2'
    });

    if (hitBot) {
      const dmg = Math.round(w.damage * (isHeadshot ? w.hsMult : 1));
      damageDealt += dmg;
      hitBot.hp -= dmg;
      hitBot.hitFlash = 0.14;
      hitBot.stagger = isHeadshot ? 1.0 : 0.62;
      hitBot.radarReveal = 3.0;
      hitmarkerTimer = isHeadshot ? 0.24 : 0.14;
      if (hitmarker) hitmarker.classList.toggle('hs', isHeadshot);
      window.TacFX.playHitmarker(isHeadshot);
      sparks.push({ x: hitBot.x, y: hitBot.y, life: 0.22, color: isHeadshot ? '#f5b942' : '#ff4655', count: isHeadshot ? 10 : 6 });

      if (hitBot.hp <= 0) {
        eliminateBot(hitBot, 'YOU', w.short, isHeadshot);
      }
    } else if (wallDist < w.range) {
      sparks.push({ x: player.x + dx * wallDist, y: player.y + dy * wallDist, life: 0.18, color: '#fef08a', count: 5 });
    }

    updateHUD();
  }

  function eliminateBot(bot, killerName, weaponShort, isHs) {
    if (!bot.alive) return;
    bot.alive = false;
    corpses.push({
      x: bot.x, y: bot.y,
      color: bot.color,
      role: bot.role || 'assault',
      fall: 0,
      life: 3.0,
      maxLife: 3.0,
      side: Math.random() < 0.5 ? -1 : 1,
      helmetPop: Boolean(isHs)
    });
    // Drop a loot crate!
    loot.push({
      x: bot.x, y: bot.y,
      type: Math.random() < 0.45 ? 'med' : Math.random() < 0.7 ? 'armor' : 'ammo',
      alive: true, bob: 0
    });

    const isMine = killerName === 'YOU';
    pushKillFeed(killerName, bot.name, weaponShort, isHs, isMine);

    if (isMine) {
      kills++;
      if (isHs) headshots++;
      killStreak++;
      killBannerTimer = 2.1;
      const label = killStreak >= 5 ? 'ACE!' : `${killStreak}K`;
      if (kbBadge) kbBadge.textContent = label;
      if (kbText) kbText.textContent = bot.name;
      if (kbSub) {
        kbSub.textContent = isHs ? 'HEADSHOT ★' : weaponShort;
        kbSub.classList.remove('hidden');
      }
      if (killBanner) {
        killBanner.classList.remove('hidden');
      }
      window.TacFX.playKill(killStreak);
      pokiCall('happyTime');
    }

    checkMatchEnd();
  }

  function pushKillFeed(killer, victim, weapon, isHs, isMine) {
    if (!killFeed) return;
    const item = document.createElement('div');
    item.className = 'kf-item' + (isMine ? ' mine' : '');
    item.textContent = `${killer} [${weapon}${isHs ? ' ★' : ''}] ${victim}`;
    killFeed.prepend(item);
    while (killFeed.children.length > 5) killFeed.removeChild(killFeed.lastChild);
    setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 5500);
  }

  function damagePlayer(amount, fromBot = false) {
    if (mode !== 'playing' || !player.alive) return;
    if (player.armor > 0) {
      const absorbed = Math.min(player.armor, Math.round(amount * 0.55));
      player.armor -= absorbed;
      amount -= absorbed;
    }
    player.hp = Math.max(0, player.hp - amount);
    damageFlash = fromBot ? 0.85 : 0.45;
    if (fromBot) {
      shake = Math.max(shake, 6);
      window.TacFX.playHurt();
    }
    if (player.hp <= 0) {
      player.alive = false;
      endMatch(false);
    }
    updateHUD();
  }

  function countAlive() {
    let n = player && player.alive ? 1 : 0;
    for (const b of bots) if (b.alive) n++;
    return n;
  }

  function checkMatchEnd() {
    if (mode !== 'playing') return;
    const alive = countAlive();
    if (player.alive && alive <= 1) {
      endMatch(true);
    }
  }

  function endMatch(victory) {
    mode = 'ended';
    firing = false;
    ads = false;
    exitPointerLock();
    pokiCall('gameplayStop');

    const rank = victory ? 1 : countAlive() + 1;
    if (victory) {
      save.wins++;
      window.TacFX.playVictory();
      pokiCall('happyTime');
    }
    save.kills += kills;
    save.hs += headshots;
    persistSave();

    if (endRank) endRank.textContent = `#${rank}`;
    if (endTitle) endTitle.textContent = victory ? 'VICTORY ROYALE!' : 'ELIMINATED';
    if (endSub) endSub.textContent = victory ? 'Last Agent Standing — Winner!' : `Finished #${rank} of 12`;
    if (endKills) endKills.textContent = kills;
    if (endHs) endHs.textContent = headshots;
    if (endDmg) endDmg.textContent = damageDealt;
    if (endTime) endTime.textContent = `${Math.floor(matchTime)}s`;

    hud.classList.add('hidden');
    crosshair.classList.add('hidden');
    sniperScope.classList.add('hidden');
    lockToast.classList.add('hidden');
    touchUi.classList.add('hidden');
    screenEnd.classList.remove('hidden');
    updateMenuStats();
  }

  // --- Update Loop ---
  function update(dt) {
    time += dt;
    for (const c of clouds) {
      c.x += c.s * dt;
      if (c.x > 1.25) c.x = -0.25;
    }

    if (mode === 'menu') {
      // Smooth live 3D camera tour around central courtyard!
      const ang = time * 0.22;
      player.x = 16 + Math.cos(ang) * 7.2;
      player.y = 16 + Math.sin(ang) * 7.2;
      player.angle = Math.atan2(16 - player.y, 16 - player.x) + Math.sin(time * 0.35) * 0.28;
      player.pitch = Math.sin(time * 0.4) * 0.03;
      for (const b of bots) {
        b.stride += dt * 4;
        b.angle += dt * 0.6;
      }
      return;
    }

    if (mode !== 'playing') return;
    matchTime += dt;

    // Cooldowns & VFX decay
    if (player.fireCd > 0) player.fireCd = Math.max(0, player.fireCd - dt);
    if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
    if (player.smokeCd > 0) player.smokeCd = Math.max(0, player.smokeCd - dt);
    if (muzzleFlash > 0) muzzleFlash = Math.max(0, muzzleFlash - dt);
    if (boltAnim > 0) boltAnim = Math.max(0, boltAnim - dt * 1.15);
    if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - dt * 2.4);
    if (healFlash > 0) healFlash = Math.max(0, healFlash - dt * 2.2);
    if (dashFlash > 0) dashFlash = Math.max(0, dashFlash - dt * 3.0);
    if (shake > 0) shake = Math.max(0, shake - dt * 28);
    player.recoilOffset = Math.max(0, player.recoilOffset - dt * 95);
    player.pitch *= Math.pow(0.22, dt);

    if (hitmarkerTimer > 0) {
      hitmarkerTimer -= dt;
      if (hitmarker) hitmarker.classList.remove('hidden');
    } else if (hitmarker) {
      hitmarker.classList.add('hidden');
    }
    if (killBannerTimer > 0) {
      killBannerTimer -= dt;
      if (killBannerTimer <= 0 && killBanner) killBanner.classList.add('hidden');
    }

    // Reloading
    if (player.reloading) {
      player.reloadTimer -= dt;
      if (player.reloadTimer <= 0) {
        const w = curWeapon();
        const need = w.mag - player.mag[w.id];
        const take = Math.min(need, player.reserve[w.id]);
        player.mag[w.id] += take;
        player.reserve[w.id] -= take;
        player.reloading = false;
        window.TacFX.playReload(true);
        updateHUD();
      }
    }

    // Keyboard turn support (Left/Right arrow option if not using mouse)
    if (keys.KeyJ) player.angle -= 2.4 * dt;
    if (keys.KeyL) player.angle += 2.4 * dt;

    // Player Movement
    const w = curWeapon();
    let fwd = 0, str = 0;
    if (keys.KeyW || keys.ArrowUp) fwd += 1;
    if (keys.KeyS || keys.ArrowDown) fwd -= 1;
    if (keys.KeyD || keys.ArrowRight) str += 1;
    if (keys.KeyA || keys.ArrowLeft) str -= 1;
    strafeTilt += ((str * 0.045) - strafeTilt) * Math.min(1, dt * 10);
    if (Math.abs(joyVecX) > 0.1 || Math.abs(joyVecY) > 0.1) {
      fwd += -joyVecY;
      str += joyVecX;
    }

    const sprinting = (keys.ShiftLeft || keys.ShiftRight) && !ads && fwd > 0;
    const baseSpeed = 4.6 * w.speedMult * (ads ? 0.58 : sprinting ? 1.32 : 1.0);
    const fx = Math.cos(player.angle), fy = Math.sin(player.angle);
    const rx = -fy, ry = fx;

    let mvx = fx * fwd + rx * str;
    let mvy = fy * fwd + ry * str;
    const mLen = Math.hypot(mvx, mvy);
    player.moving = mLen > 0.08;
    if (mLen > 0.01) {
      mvx = (mvx / mLen) * baseSpeed * Math.min(1, mLen);
      mvy = (mvy / mLen) * baseSpeed * Math.min(1, mLen);
    }

    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      mvx += player.dashVx;
      mvy += player.dashVy;
    }

    moveWithCollide(player, mvx * dt, mvy * dt);

    // Jump physics
    player.vz -= 16 * dt;
    player.z += player.vz * dt;
    if (player.z < 0) { player.z = 0; player.vz = 0; }

    // Walk bob & footsteps
    if (player.moving && player.z === 0) {
      const freq = sprinting ? 12.5 : 9.2;
      player.bobPhase += dt * freq;
      player.bobAmp = Math.min(1, player.bobAmp + dt * 8);
      footstepAccum += dt * (sprinting ? 1.45 : 1);
      if (footstepAccum > 0.42) {
        footstepAccum = 0;
        window.TacFX.playFootstep();
      }
    } else {
      player.bobAmp = Math.max(0, player.bobAmp - dt * 8);
    }

    // Continuous auto-fire
    if (firing && w.auto) fireWeapon();

    // Update crosshair spread
    if (crosshair) {
      const sp = ads ? 3 : player.moving ? 13 : muzzleFlash > 0 ? 15 : 6;
      crosshair.style.setProperty('--spread', `${sp}px`);
      crosshair.classList.toggle('hidden', w.sniperScope && ads);
    }
    if (sniperScope) {
      sniperScope.classList.toggle('hidden', !(w.sniperScope && ads));
    }

    // Pickups
    for (const l of loot) {
      if (!l.alive) continue;
      l.bob += dt * 3.5;
      if (Math.hypot(l.x - player.x, l.y - player.y) < 0.85) {
        l.alive = false;
        window.TacFX.playPickup();
        if (l.type === 'med') {
          if (player.hp < player.maxHp) {
            player.hp = Math.min(player.maxHp, player.hp + 35);
            healFlash = 0.55;
          } else {
            player.meds = Math.min(5, player.meds + 1);
          }
        } else if (l.type === 'armor') {
          player.armor = Math.min(player.maxArmor, player.armor + 50);
        } else {
          player.reserve[0] += 30;
          player.reserve[1] += 6;
          player.reserve[2] += 36;
        }
        updateHUD();
      }
    }

    // Smokes
    for (let i = smokes.length - 1; i >= 0; i--) {
      const s = smokes[i];
      s.life -= dt;
      s.r = Math.min(s.maxR, s.r + dt * 4.5);
      if (s.life <= 0) smokes.splice(i, 1);
    }

    // PUBG Shrinking Blue Zone
    zone.timer -= dt;
    if (zone.timer <= 0) {
      if (!zone.shrinking) {
        zone.shrinking = true;
        zone.timer = 18;
      } else {
        zone.shrinking = false;
        zone.phase++;
        zone.x = zone.targetX;
        zone.y = zone.targetY;
        zone.r = zone.targetR;
        zone.targetR = Math.max(2.2, zone.r * 0.55);
        zone.targetX = Math.max(5, Math.min(MAP_SIZE - 5, zone.x + (Math.random() - 0.5) * zone.r * 0.35));
        zone.targetY = Math.max(5, Math.min(MAP_SIZE - 5, zone.y + (Math.random() - 0.5) * zone.r * 0.35));
        zone.dps = 3 + zone.phase * 2.5;
        zone.timer = 18;
      }
    }
    if (zone.shrinking) {
      const frac = dt / Math.max(0.5, zone.timer + dt);
      zone.x += (zone.targetX - zone.x) * frac;
      zone.y += (zone.targetY - zone.y) * frac;
      zone.r += (zone.targetR - zone.r) * frac;
    }

    const inStorm = Math.hypot(player.x - zone.x, player.y - zone.y) > zone.r;
    if (inStorm) {
      damagePlayer(zone.dps * dt, false);
    }
    if (fxZone) fxZone.style.opacity = inStorm ? '0.92' : '0';
    if (fxDamage) fxDamage.style.opacity = String(Math.max(0, damageFlash));
    if (fxHeal) fxHeal.style.opacity = String(Math.max(0, healFlash));
    if (fxDash) fxDash.style.opacity = String(Math.max(0, dashFlash));

    // AI Bot Update (fights Player AND other bots!)
    for (const b of bots) {
      if (!b.alive) continue;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      if (b.stagger > 0) b.stagger = Math.max(0, b.stagger - dt * 4.5);
      if (b.muzzle > 0) b.muzzle = Math.max(0, b.muzzle - dt);
      if (b.radarReveal > 0) b.radarReveal = Math.max(0, b.radarReveal - dt);

      // Storm damage on bots
      if (Math.hypot(b.x - zone.x, b.y - zone.y) > zone.r) {
        b.hp -= zone.dps * dt;
        if (b.hp <= 0) {
          eliminateBot(b, 'BLUE ZONE', 'STORM', false);
          continue;
        }
      }

      // Find nearest visible enemy target (player or another bot!)
      let target = null;
      let targetDist = 14.5;
      if (player.alive) {
        const pd = Math.hypot(player.x - b.x, player.y - b.y);
        if (pd < targetDist && hasLineOfSight(b.x, b.y, player.x, player.y, true)) {
          targetDist = pd;
          target = player;
        }
      }
      for (const other of bots) {
        if (!other.alive || other === b) continue;
        const od = Math.hypot(other.x - b.x, other.y - b.y);
        if (od < targetDist && hasLineOfSight(b.x, b.y, other.x, other.y, true)) {
          targetDist = od;
          target = other;
        }
      }

      if (target) {
        b.angle = Math.atan2(target.y - b.y, target.x - b.x);
        b.strafeTimer -= dt;
        if (b.strafeTimer <= 0) {
          b.strafeDir *= -1;
          b.strafeTimer = 1.2 + Math.random() * 1.4;
        }
        const sa = b.angle + Math.PI * 0.5 * b.strafeDir;
        let mvx = Math.cos(sa) * 1.9;
        let mvy = Math.sin(sa) * 1.9;
        if (targetDist > 8.5) {
          mvx += Math.cos(b.angle) * 1.4;
          mvy += Math.sin(b.angle) * 1.4;
        } else if (targetDist < 3.6) {
          mvx -= Math.cos(b.angle) * 1.3;
          mvy -= Math.sin(b.angle) * 1.3;
        }
        moveWithCollide(b, mvx * dt, mvy * dt);
        b.stride += dt * 7;

        b.fireTimer -= dt;
        if (b.fireTimer <= 0.32 && b.fireTimer > 0) {
          b.aimFlash = 1;
        }
        if (b.fireTimer <= 0) {
          b.aimFlash = 0;
          b.muzzle = 0.08;
          b.radarReveal = 2.6;
          b.fireTimer = 0.95 + Math.random() * 0.85;
          const distToPlayer = Math.hypot(b.x - player.x, b.y - player.y);
          window.TacFX.playDistantShot(Math.max(0.1, 1 - distToPlayer / 24));

          tracers.push({ x1: b.x, y1: b.y, x2: target.x, y2: target.y, life: 0.08, color: '#ff8a8a' });

          const acc = target === player ? Math.max(0.22, (b.role === 'recon' ? 0.58 : 0.48) - targetDist * 0.022) : 0.48;
          if (Math.random() < acc) {
            const dmg = b.role === 'recon'
              ? 15 + Math.floor(Math.random() * 7)
              : b.role === 'heavy'
                ? 10 + Math.floor(Math.random() * 6)
                : 8 + Math.floor(Math.random() * 5);
            if (target === player) {
              damagePlayer(dmg, true);
            } else {
              target.hp -= dmg * 1.6;
              target.hitFlash = 0.12;
              if (target.hp <= 0) {
                eliminateBot(target, b.name, 'RIFLE', Math.random() < 0.25);
              }
            }
          }
        }
      } else {
        // Roam toward safe zone!
        b.roamTimer -= dt;
        if (b.roamTimer <= 0 || Math.hypot(b.roamX - b.x, b.roamY - b.y) < 1.2) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * Math.max(2, zone.targetR * 0.85);
          b.roamX = Math.max(2, Math.min(MAP_SIZE - 2, zone.targetX + Math.cos(ang) * rad));
          b.roamY = Math.max(2, Math.min(MAP_SIZE - 2, zone.targetY + Math.sin(ang) * rad));
          b.roamTimer = 3 + Math.random() * 3;
        }
        const a = Math.atan2(b.roamY - b.y, b.roamX - b.x);
        b.angle = a;
        const ox = b.x, oy = b.y;
        moveWithCollide(b, Math.cos(a) * 2.5 * dt, Math.sin(a) * 2.5 * dt);
        if (Math.hypot(b.x - ox, b.y - oy) < 0.01) b.roamTimer = 0; // stuck -> repick
        b.stride += dt * 5;
      }
    }

    // FX decay
    for (let i = tracers.length - 1; i >= 0; i--) {
      tracers[i].life -= dt;
      if (tracers[i].life <= 0) tracers.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      sparks[i].life -= dt;
      if (sparks[i].life <= 0) sparks.splice(i, 1);
    }
    for (let i = casings.length - 1; i >= 0; i--) {
      const c = casings[i];
      c.life -= dt;
      c.vy += 680 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += 12 * dt;
      if (c.life <= 0) casings.splice(i, 1);
    }
    for (let i = barrelSmoke.length - 1; i >= 0; i--) {
      const sm = barrelSmoke[i];
      sm.life -= dt;
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.r += dt * 32;
      if (sm.life <= 0) barrelSmoke.splice(i, 1);
    }
    for (let i = corpses.length - 1; i >= 0; i--) {
      const co = corpses[i];
      co.fall = Math.min(1, co.fall + dt * 3.2);
      co.life -= dt;
      if (co.life <= 0) corpses.splice(i, 1);
    }

    updateHUD();
  }

  // --- HUD Update ---
  function updateHUD() {
    if (!player) return;
    const w = curWeapon();
    if (hudAlive) hudAlive.textContent = countAlive();
    if (hudKills) hudKills.textContent = kills;
    if (barHp) {
      barHp.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
      barHp.classList.toggle('low', player.hp <= 30);
    }
    if (valHp) valHp.textContent = Math.ceil(player.hp);
    if (barArmor) barArmor.style.width = `${Math.max(0, (player.armor / player.maxArmor) * 100)}%`;
    if (valArmor) valArmor.textContent = Math.ceil(player.armor);
    if (valMeds) valMeds.textContent = player.meds;
    if (hudWeaponName) hudWeaponName.textContent = w.name;
    if (hudAmmo) hudAmmo.textContent = player.mag[w.id];
    if (hudReserve) hudReserve.textContent = player.reserve[w.id];
    if (reloadTag) reloadTag.classList.toggle('hidden', !player.reloading);

    if (abDash && abDashCd) {
      const ready = player.dashCd <= 0;
      abDash.classList.toggle('ready', ready);
      abDashCd.classList.toggle('hidden', ready);
      if (!ready) abDashCd.textContent = Math.ceil(player.dashCd);
    }
    if (abSmoke && abSmokeCd) {
      const ready = player.smokeCd <= 0;
      abSmoke.classList.toggle('ready', ready);
      abSmokeCd.classList.toggle('hidden', ready);
      if (!ready) abSmokeCd.textContent = Math.ceil(player.smokeCd);
    }
    if (zoneTimerEl && zone) {
      zoneTimerEl.textContent = zone.shrinking
        ? `CLOSING • ${Math.ceil(zone.timer)}s`
        : `ZONE ${zone.phase} • ${Math.ceil(zone.timer)}s`;
    }
  }

  function updateWeaponTabs() {
    document.querySelectorAll('.w-tab').forEach(el => {
      el.classList.toggle('active', Number(el.getAttribute('data-w')) === player.weaponIdx);
    });
  }

  function updateMenuStats() {
    if (stWins) stWins.textContent = save.wins;
    if (stKills) stKills.textContent = save.kills;
    if (stHs) stHs.textContent = save.hs;
  }

  // --- 3D Textured Raycaster Renderer ---
  function render() {
    const pal = MAP_THEMES[save.map] || MAP_THEMES.dust;
    const w = curWeapon();
    const fov = ads ? w.zoomFov : 1.04;
    const bobOffset = Math.sin(player.bobPhase) * 7 * player.bobAmp;
    const shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    const shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    const horizon = Math.round(viewH * 0.5 + player.pitch * viewH * 0.65 + player.z * 62 + bobOffset + shakeY);

    // 1. Sky Dome Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, Math.max(20, horizon));
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(0.65, pal.skyMid);
    sky.addColorStop(1, pal.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, Math.max(0, horizon));

    // Sun / Moon disc rotating with player angle
    const sunAngle = ((Math.atan2(0.7, 0.7) - player.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    if (Math.abs(sunAngle) < 1.3) {
      const sx = viewW * 0.5 + (sunAngle / fov) * viewW;
      const sy = Math.max(40, horizon - viewH * 0.25);
      const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
      sg.addColorStop(0, pal.sunColor);
      sg.addColorStop(0.35, 'rgba(255,245,200,0.28)');
      sg.addColorStop(1, 'rgba(255,245,200,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, 90, 0, Math.PI * 2);
      ctx.fill();
    }

    // Twinkling stars on NIGHT OPS
    if (pal.isNight) {
      for (const st of stars) {
        const sx = (((st.x - player.angle / (Math.PI * 2)) % 1) + 1) % 1 * viewW;
        const sy = st.y * Math.max(80, horizon * 1.4);
        if (sy < horizon - 10) {
          ctx.fillStyle = `rgba(240,249,255,${(0.35 + 0.55 * Math.abs(Math.sin(time * 2.2 + st.tw))).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Realistic two-tone cumulus clouds (warm sunlit crown + cool shadow base)
    for (const cl of clouds) {
      const cx = (((cl.x - player.angle / (Math.PI * 2)) % 1) + 1) % 1 * (viewW + 280) - 140;
      const cy = Math.max(20, horizon * cl.y * 2.05);
      if (cy < horizon - 14) {
        const r = Math.max(10, cl.h * 0.85);
        // Shadow base
        ctx.fillStyle = pal.isNight ? 'rgba(30,41,59,0.28)' : 'rgba(130,150,175,0.24)';
        ctx.beginPath();
        ctx.arc(cx + 2, cy + 5, r * 0.95, 0, Math.PI * 2);
        ctx.arc(cx + r * 1.15, cy + 3, r * 1.12, 0, Math.PI * 2);
        ctx.arc(cx + r * 2.45, cy + 6, r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        // Lit cloud crown
        ctx.fillStyle = pal.isNight ? 'rgba(148,163,184,0.14)' : 'rgba(255,252,245,0.56)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.arc(cx + r * 1.1, cy - r * 0.30, r * 1.18, 0, Math.PI * 2);
        ctx.arc(cx + r * 2.4, cy + r * 0.02, r * 0.92, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distant circling birds on daylight maps for living world feel!
    if (!pal.isNight) {
      ctx.strokeStyle = 'rgba(35,30,28,0.45)';
      ctx.lineWidth = 1.4;
      for (let bi = 0; bi < 4; bi++) {
        const bx = (((0.18 * bi + time * 0.018 - player.angle / (Math.PI * 2)) % 1) + 1) % 1 * viewW;
        const by = Math.max(24, horizon * (0.28 + bi * 0.07) + Math.sin(time * 2 + bi) * 8);
        const flap = Math.sin(time * 8 + bi * 2) * 3.5;
        ctx.beginPath();
        ctx.moveTo(bx - 6, by + flap); ctx.lineTo(bx, by); ctx.lineTo(bx + 6, by + flap);
        ctx.stroke();
      }
    }

    // Layered Realistic Architectural Skyline (Far haze + Mid towers/cranes/windows!)
    const skyShift = ((player.angle / (Math.PI * 2)) % 1) * viewW;
    // Far hazy mountain / skyline layer
    ctx.fillStyle = pal.isNight ? 'rgba(18, 22, 48, 0.55)' : 'rgba(255, 255, 255, 0.22)';
    let fbx = -viewW + ((-(skyShift * 0.45) % viewW) + viewW) % viewW;
    for (let rep = 0; rep < 3; rep++) {
      for (let idx = 0; idx < skyline.length; idx += 2) {
        const b = skyline[idx];
        const bw = b.w * viewW * 2.1;
        const bh = b.h * viewH * 1.15;
        ctx.fillRect(fbx, horizon - bh, bw + 1, bh);
        fbx += bw;
      }
    }
    // Mid detailed buildings with rooftops, antennas, cranes & lit windows!
    let bx = -viewW + (-(skyShift % viewW) + viewW) % viewW;
    for (let rep = 0; rep < 3; rep++) {
      for (let idx = 0; idx < skyline.length; idx++) {
        const b = skyline[idx];
        const bw = b.w * viewW;
        const bh = b.h * viewH * 0.92;
        ctx.fillStyle = pal.skyline;
        ctx.fillRect(bx, horizon - bh, bw + 1, bh);
        // Stepped rooftop penthouse / water tank
        if (idx % 3 === 0) {
          ctx.fillRect(bx + bw * 0.2, horizon - bh - 9, bw * 0.55, 9);
        }
        // Radio antenna + blinking aviation beacon on tallest towers
        if (idx % 5 === 0) {
          const ax = bx + bw * 0.5;
          ctx.fillRect(ax - 1, horizon - bh - 26, 2, 26);
          if (Math.sin(time * 3 + idx) > 0) {
            ctx.fillStyle = '#ff4655';
            ctx.beginPath(); ctx.arc(ax, horizon - bh - 26, 2.2, 0, Math.PI * 2); ctx.fill();
          }
        }
        // Lit tower window grid on NIGHT OPS (subtle glass reflections on day maps)
        if (bw > 18 && bh > 28) {
          ctx.fillStyle = pal.isNight ? 'rgba(253, 230, 138, 0.34)' : 'rgba(255, 255, 255, 0.14)';
          for (let wy = horizon - bh + 8; wy < horizon - 8; wy += 10) {
            for (let wx = bx + 5; wx < bx + bw - 6; wx += 8) {
              if ((Math.floor(wx + wy) + idx) % 3 !== 0) {
                ctx.fillRect(wx, wy, 4, 5);
              }
            }
          }
        }
        bx += bw;
      }
    }

    // 2. Realistic Perspective-Textured Ground Floor (Courtyard Paving / Asphalt Seams)
    const flr = ctx.createLinearGradient(0, Math.max(0, horizon), 0, viewH);
    flr.addColorStop(0, pal.floorFar);
    flr.addColorStop(0.35, pal.floorNear);
    flr.addColorStop(1, pal.isNight ? '#111524' : '#8a6c48');
    ctx.fillStyle = flr;
    ctx.fillRect(0, Math.max(0, horizon), viewW, Math.max(0, viewH - horizon));

    // Perspective ground paving horizontal bands (moves realistically as you walk!)
    const walkFrac = ((Math.hypot(player.x, player.y)) % 1);
    ctx.strokeStyle = pal.isNight ? 'rgba(56,189,248,0.10)' : 'rgba(55,38,22,0.13)';
    ctx.lineWidth = 1.2;
    for (let r = 1; r <= 12; r++) {
      const dNorm = (r - walkFrac * 0.6) / 12;
      const py = horizon + Math.pow(Math.max(0.02, dNorm), 2.25) * (viewH - horizon);
      if (py > horizon + 2 && py < viewH) {
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(viewW, py);
        ctx.stroke();
      }
    }
    // Subtle perspective tile lines converging to horizon
    const tileShift = (((player.angle * 3.5) % 1) + 1) % 1;
    for (let t = -8; t <= 8; t++) {
      const topX = viewW * 0.5 + (t - tileShift) * (viewW * 0.045);
      const botX = viewW * 0.5 + (t - tileShift) * (viewW * 0.34);
      ctx.beginPath();
      ctx.moveTo(topX, Math.max(0, horizon));
      ctx.lineTo(botX, viewH);
      ctx.stroke();
    }

    // 3. Multi-Layer Variable-Height Textured 3D DDA Raycasting Pass!
    // Allows towering multi-story buildings & compound walls to rise realistically behind crates!
    const numRays = Math.max(260, Math.min(540, Math.floor(viewW / 2.2)));
    const stripW = viewW / numRays + 0.9;
    if (depthBuf.length !== numRays) depthBuf = new Float32Array(numRays);

    const roofPal = ROOF_COLORS[save.map] || ROOF_COLORS.dust;
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    const planeScale = Math.tan(fov * 0.5);
    const planeX = -dirY * planeScale;
    const planeY = dirX * planeScale;
    const heightScale = 0.95 / Math.max(0.32, planeScale * 1.45);

    for (let i = 0; i < numRays; i++) {
      const camX = (2 * i) / numRays - 1;
      const rdx = dirX + planeX * camX;
      const rdy = dirY + planeY * camX;

      let mapX = Math.floor(player.x);
      let mapY = Math.floor(player.y);
      const deltaX = Math.abs(rdy) < 1e-6 && Math.abs(rdx) < 1e-6 ? 1e30 : Math.abs(1 / (rdx || 1e-6));
      const deltaY = Math.abs(rdx) < 1e-6 && Math.abs(rdy) < 1e-6 ? 1e30 : Math.abs(1 / (rdy || 1e-6));

      let stepX, stepY, sideX, sideY;
      if (rdx < 0) { stepX = -1; sideX = (player.x - mapX) * deltaX; }
      else { stepX = 1; sideX = (mapX + 1.0 - player.x) * deltaX; }
      if (rdy < 0) { stepY = -1; sideY = (player.y - mapY) * deltaY; }
      else { stepY = 1; sideY = (mapY + 1.0 - player.y) * deltaY; }

      const hits = [];
      let maxHSeen = 0;
      let side = 0;
      for (let s = 0; s < 52; s++) {
        if (sideX < sideY) { sideX += deltaX; mapX += stepX; side = 0; }
        else { sideY += deltaY; mapY += stepY; side = 1; }
        if (mapX < 0 || mapY < 0 || mapX >= MAP_SIZE || mapY >= MAP_SIZE) {
          const pd = Math.max(0.15, side === 0 ? (sideX - deltaX) : (sideY - deltaY));
          hits.push({ id: 1, dist: pd, side, hMult: 2.05, rdx, rdy });
          break;
        }
        const cell = mapGrid[mapY][mapX];
        if (cell > 0) {
          const hMult = WALL_HEIGHTS[cell] || 1.0;
          const pd = Math.max(0.15, side === 0 ? (sideX - deltaX) : (sideY - deltaY));
          if (hits.length === 0 || hMult > maxHSeen + 0.08) {
            hits.push({ id: cell, dist: pd, side, hMult, rdx, rdy });
            if (hMult > maxHSeen) maxHSeen = hMult;
          }
          if (hMult >= 2.0 || hits.length >= 4) break;
        }
      }

      const closestDist = hits.length > 0 ? hits[0].dist : 48;
      depthBuf[i] = closestDist;
      const drawX = i * (viewW / numRays) + shakeX * 0.35;

      // Draw far -> near so taller buildings rise seamlessly behind shorter crates & containers!
      for (let k = hits.length - 1; k >= 0; k--) {
        const h = hits[k];
        const baseH = (viewH / h.dist) * heightScale;
        const wallBottom = horizon + baseH * 0.44;
        const wallH = Math.min(viewH * 4.5, baseH * h.hMult);
        const drawTop = wallBottom - wallH;

        let wallX = h.side === 0 ? player.y + h.dist * h.rdy : player.x + h.dist * h.rdx;
        wallX -= Math.floor(wallX);
        const texX = Math.max(0, Math.min(TEX_SIZE - 1, Math.floor(wallX * TEX_SIZE)));
        const tex = textures[h.id] || textures[1];
        if (tex) {
          ctx.drawImage(tex, texX, 0, 1, TEX_SIZE, drawX, drawTop, stripW, wallH);
        }

        // Solid 3D sunlit roof-cap lip on short structures (crates, barriers, containers)
        if (h.hMult < 1.65 && drawTop > horizon * 0.02 && drawTop < viewH) {
          const capH = Math.max(2, Math.min(18, baseH * 0.065));
          ctx.fillStyle = roofPal[h.id] || '#475569';
          ctx.fillRect(drawX, drawTop - capH * 0.55, stripW, capH);
          ctx.fillStyle = 'rgba(255,250,235,0.22)';
          ctx.fillRect(drawX, drawTop - capH * 0.55, stripW, Math.max(1, capH * 0.3));
        }

        // Directional face lighting + atmospheric distance fog
        const shadeAlpha = Math.min(0.76, (h.side === 1 ? 0.22 : 0) + h.dist * 0.028 - (muzzleFlash > 0 ? 0.12 : 0));
        if (shadeAlpha > 0.02) {
          ctx.fillStyle = `rgba(${pal.fog[0]},${pal.fog[1]},${pal.fog[2]},${shadeAlpha.toFixed(2)})`;
          ctx.fillRect(drawX, drawTop, stripW, wallH);
        }

        // Grounded Ambient Occlusion contact shadow strip directly beneath closest face!
        if (k === 0 && h.dist < 18) {
          const aoH = Math.max(4, Math.min(34, baseH * 0.12));
          const aoAlpha = Math.max(0.06, 0.38 - h.dist * 0.019);
          ctx.fillStyle = `rgba(10, 8, 6, ${aoAlpha.toFixed(2)})`;
          ctx.fillRect(drawX, wallBottom - 1, stripW, aoH);
        }
      }

      // Visible 3D PUBG Blue Zone Curtain
      if (zone) {
        const ozx = player.x - zone.x;
        const ozy = player.y - zone.y;
        const a = rdx * rdx + rdy * rdy;
        const b = 2 * (ozx * rdx + ozy * rdy);
        const c = ozx * ozx + ozy * ozy - zone.r * zone.r;
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
          const tHit = (-b + Math.sqrt(disc)) / (2 * a);
          if (tHit > 0.4 && tHit < closestDist) {
            ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
            const zH = Math.min(viewH * 1.4, viewH / tHit);
            ctx.fillRect(drawX, horizon - zH * 0.65, stripW, zH * 1.25);
          }
        }
      }
    }

    // 4. Depth-Sorted 3D Sprites (Props, Corpses, Bots, Loot Crates, Smoke Orbs!)
    const sprites = [];
    for (const pr of props) {
      sprites.push({ kind: 'prop', x: pr.x, y: pr.y, d: Math.hypot(pr.x - player.x, pr.y - player.y), ref: pr });
    }
    for (const co of corpses) {
      sprites.push({ kind: 'corpse', x: co.x, y: co.y, d: Math.hypot(co.x - player.x, co.y - player.y) + 0.05, ref: co });
    }
    for (const b of bots) {
      if (!b.alive) continue;
      sprites.push({ kind: 'bot', x: b.x, y: b.y, d: Math.hypot(b.x - player.x, b.y - player.y), ref: b });
    }
    for (const l of loot) {
      if (!l.alive) continue;
      sprites.push({ kind: 'loot', x: l.x, y: l.y, d: Math.hypot(l.x - player.x, l.y - player.y), ref: l });
    }
    for (const s of smokes) {
      sprites.push({ kind: 'smoke', x: s.x, y: s.y, d: Math.hypot(s.x - player.x, s.y - player.y), ref: s });
    }
    sprites.sort((a, b) => b.d - a.d);

    const invDet = 1.0 / (planeX * dirY - dirX * planeY || 1e-6);

    for (const sp of sprites) {
      const sx = sp.x - player.x;
      const sy = sp.y - player.y;
      const tx = invDet * (dirY * sx - dirX * sy);
      const ty = invDet * (-planeY * sx + planeX * sy);
      if (ty <= 0.25) continue;

      const screenX = (viewW * 0.5) * (1 + tx / ty);
      const scaleFactor = 0.95 / Math.max(0.32, planeScale * 1.45);
      const spH = Math.min(viewH * 2.4, (viewH / ty) * scaleFactor);
      const rayIdx = Math.floor((screenX / viewW) * numRays);
      if (rayIdx >= 0 && rayIdx < numRays && ty > depthBuf[rayIdx] + 0.25 && sp.kind !== 'smoke') continue;

      if (sp.kind === 'bot') {
        drawBotSprite(sp.ref, screenX, horizon, spH, ty);
      } else if (sp.kind === 'prop') {
        drawPropSprite(sp.ref, screenX, horizon, spH, ty);
      } else if (sp.kind === 'corpse') {
        drawCorpseSprite(sp.ref, screenX, horizon, spH);
      } else if (sp.kind === 'loot') {
        drawLootSprite(sp.ref, screenX, horizon, spH, ty);
      } else if (sp.kind === 'smoke') {
        drawSmokeSprite(sp.ref, screenX, horizon, spH);
      }
    }

    // 5. Bullet Tracers
    for (const tr of tracers) {
      const sx = tr.x2 - player.x;
      const sy = tr.y2 - player.y;
      const tx = invDet * (dirY * sx - dirX * sy);
      const ty = invDet * (-planeY * sx + planeX * sy);
      if (ty <= 0.3) continue;
      const ex = (viewW * 0.5) * (1 + tx / ty);
      const ey = horizon + (Math.random() - 0.5) * 14;
      ctx.save();
      ctx.strokeStyle = tr.color;
      ctx.globalAlpha = Math.max(0, tr.life / 0.085);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(viewW * 0.54, viewH * 0.68);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Impact Sparks
    for (const s of sparks) {
      const sx = s.x - player.x;
      const sy = s.y - player.y;
      const tx = invDet * (dirY * sx - dirX * sy);
      const ty = invDet * (-planeY * sx + planeX * sy);
      if (ty <= 0.3) continue;
      const ex = (viewW * 0.5) * (1 + tx / ty);
      const r = Math.max(2, Math.min(28, (22 / ty) * (s.life / 0.22)));
      ctx.save();
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.life * 4);
      ctx.beginPath();
      ctx.arc(ex, horizon, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Gun-barrel rising smoke wisps
    for (const sm of barrelSmoke) {
      const a = Math.max(0, (sm.life / sm.maxLife) * 0.34);
      ctx.save();
      ctx.fillStyle = `rgba(215, 222, 232, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, Math.max(2, sm.r), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. First-Person Weapon Rig (hidden on menu & when sniper-scoped)
    if (mode === 'playing' && !(w.sniperScope && ads)) {
      drawWeaponModel(w);
    }

    // 9. Shell Casings
    for (const c of casings) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }

    // 10. Subtle atmospheric dust motes / ambient air particles
    ctx.fillStyle = pal.isNight ? 'rgba(56,189,248,0.22)' : 'rgba(255,248,225,0.28)';
    for (let m = 0; m < 14; m++) {
      const mx = ((m * 197 + time * (10 + m * 1.4)) % viewW);
      const my = ((m * 113 + Math.sin(time * 0.8 + m) * 28) % Math.max(120, viewH * 0.78));
      ctx.beginPath();
      ctx.arc(mx, my, 1.3 + (m % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 11. Minimap Radar
    if (mode === 'playing') renderMinimap();
  }

  function drawPropSprite(pr, sx, horizon, h, dist) {
    const feetY = horizon + h * 0.44;
    if (dist > 28) return;
    ctx.save();
    ctx.globalAlpha = dist > 16 ? Math.max(0.45, 1 - (dist - 16) * 0.04) : 1;

    if (pr.type === 'barrel' || pr.type === 'barrel_b') {
      const bw = Math.max(6, h * 0.28);
      const bh = Math.max(10, h * 0.46);
      const col = pr.type === 'barrel' ? '#b91c1c' : '#1d4ed8';
      const dark = pr.type === 'barrel' ? '#7f1d1d' : '#1e3a8a';
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(sx, feetY, bw * 0.62, Math.max(2, bh * 0.1), 0, 0, Math.PI * 2); ctx.fill();
      const bg = ctx.createLinearGradient(sx - bw * 0.5, feetY - bh, sx + bw * 0.5, feetY - bh);
      bg.addColorStop(0, dark); bg.addColorStop(0.32, col); bg.addColorStop(0.65, 'rgba(248,250,252,0.22)'); bg.addColorStop(1, dark);
      ctx.fillStyle = col;
      ctx.fillRect(sx - bw * 0.5, feetY - bh, bw, bh);
      ctx.fillStyle = bg;
      ctx.fillRect(sx - bw * 0.5, feetY - bh, bw, bh);
      // Barrel steel ribs + lid rim
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(sx - bw * 0.52, feetY - bh * 0.68, bw * 1.04, Math.max(1.5, bh * 0.06));
      ctx.fillRect(sx - bw * 0.52, feetY - bh * 0.34, bw * 1.04, Math.max(1.5, bh * 0.06));
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.ellipse(sx, feetY - bh, bw * 0.5, Math.max(1.5, bh * 0.08), 0, 0, Math.PI * 2); ctx.fill();
    } else if (pr.type === 'sandbag') {
      const sw = Math.max(12, h * 0.62);
      const sh = Math.max(6, h * 0.24);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(sx, feetY, sw * 0.55, Math.max(2, sh * 0.16), 0, 0, Math.PI * 2); ctx.fill();
      const rows = [
        { y: -sh * 0.3, xs: [-0.28, 0, 0.28] },
        { y: -sh * 0.66, xs: [-0.15, 0.15] },
        { y: -sh * 0.96, xs: [0] }
      ];
      for (const row of rows) {
        for (const ox of row.xs) {
          ctx.fillStyle = '#a8926d';
          ctx.beginPath();
          ctx.ellipse(sx + ox * sw, feetY + row.y, sw * 0.22, sh * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#6d5b3e';
          ctx.lineWidth = Math.max(0.8, h * 0.008);
          ctx.stroke();
        }
      }
    } else if (pr.type === 'lamp' || pr.type === 'neon_pole') {
      const ph = h * 1.55;
      const pw = Math.max(2, h * 0.042);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(sx, feetY, Math.max(4, pw * 2.2), Math.max(1.5, pw * 0.7), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx - pw * 0.5, feetY - ph, pw, ph);
      ctx.fillRect(sx - pw * 1.5, feetY - ph * 0.12, pw * 3, ph * 0.12); // bolted base
      const lx = sx + pw * 2.2;
      const ly = feetY - ph;
      ctx.fillRect(sx - pw * 0.5, ly, pw * 3.6, pw * 0.85);
      const isNight = (MAP_THEMES[save.map] || MAP_THEMES.dust).isNight;
      const glowCol = pr.type === 'neon_pole' ? '34,211,238' : '253,230,138';
      if (isNight || pr.type === 'neon_pole') {
        const lg = ctx.createRadialGradient(lx, ly + pw, 2, lx, ly + pw, Math.max(14, h * 0.42));
        lg.addColorStop(0, `rgba(${glowCol},0.85)`);
        lg.addColorStop(0.35, `rgba(${glowCol},0.22)`);
        lg.addColorStop(1, `rgba(${glowCol},0)`);
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lx, ly + pw, Math.max(14, h * 0.42), 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = `rgb(${glowCol})`;
      ctx.fillRect(lx - pw * 0.9, ly + pw * 0.5, pw * 1.8, Math.max(2, pw * 0.7));
    } else if (pr.type === 'palm') {
      const ph = h * 1.85;
      const pw = Math.max(3, h * 0.08);
      const sway = Math.sin(time * 1.6 + pr.phase) * h * 0.03;
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.beginPath(); ctx.ellipse(sx, feetY, pw * 2.4, Math.max(2, pw * 0.8), 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = pw;
      ctx.beginPath();
      ctx.moveTo(sx, feetY);
      ctx.quadraticCurveTo(sx + pw * 1.5, feetY - ph * 0.55, sx + sway, feetY - ph);
      ctx.stroke();
      // Layered palm fronds
      const tx = sx + sway, ty = feetY - ph;
      ctx.fillStyle = '#2d6a4f';
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2 + Math.sin(time * 1.3 + f) * 0.08;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(h * 0.24, 0, Math.max(6, h * 0.26), Math.max(3, h * 0.065), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (pr.type === 'mast') {
      const ph = h * 2.2;
      const pw = Math.max(2, h * 0.045);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = pw;
      ctx.beginPath(); ctx.moveTo(sx - pw * 2, feetY); ctx.lineTo(sx, feetY - ph); ctx.lineTo(sx + pw * 2, feetY); ctx.stroke();
      ctx.fillStyle = '#ff4655';
      if (Math.sin(time * 3 + pr.phase) > 0) {
        ctx.beginPath(); ctx.arc(sx, feetY - ph, Math.max(2, pw * 1.3), 0, Math.PI * 2); ctx.fill();
      }
    } else if (pr.type === 'flag_a' || pr.type === 'flag_b') {
      const ph = h * 1.35;
      const pw = Math.max(2, h * 0.028);
      const wave = Math.sin(time * 5 + pr.phase) * h * 0.04;
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - pw * 0.5, feetY - ph, pw, ph);
      ctx.fillStyle = pr.type === 'flag_a' ? '#ff4655' : '#0284c7';
      ctx.beginPath();
      ctx.moveTo(sx, feetY - ph);
      ctx.lineTo(sx + h * 0.34, feetY - ph + h * 0.05 + wave);
      ctx.lineTo(sx + h * 0.30, feetY - ph + h * 0.22 + wave);
      ctx.lineTo(sx, feetY - ph + h * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(8, Math.floor(h * 0.13))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pr.type === 'flag_a' ? 'A' : 'B', sx + h * 0.14, feetY - ph + h * 0.125 + wave * 0.4);
    }

    ctx.restore();
  }

  function drawCorpseSprite(co, sx, horizon, h) {
    const w = h * 0.50;
    const feetY = horizon + h * 0.44;
    const alpha = Math.min(1, co.life / 1.2);
    ctx.save();
    ctx.globalAlpha = alpha * 0.92;

    // Headshot flying helmet pop!
    if (co.helmetPop) {
      const popT = Math.min(1, (co.maxLife - co.life) * 2.2);
      const arcY = -h * 0.72 - Math.sin(popT * Math.PI) * h * 0.34 + popT * h * 0.62;
      const hx = sx + co.side * popT * w * 0.85;
      ctx.save();
      ctx.translate(hx, feetY + arcY);
      ctx.rotate(co.side * popT * 4.5);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3, w * 0.22), Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = co.color;
      ctx.fillRect(-w * 0.14, -w * 0.06, w * 0.28, Math.max(1.5, w * 0.05));
      ctx.restore();
    }

    ctx.translate(sx, feetY);
    ctx.rotate(co.side * co.fall * 1.48);
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, -h * 0.04, w * 0.36, Math.max(2, h * 0.05), 0, 0, Math.PI * 2); ctx.fill();
    // Legs + boots
    ctx.fillStyle = '#1b2432';
    ctx.fillRect(-w * 0.27, -h * 0.28, w * 0.21, h * 0.26);
    ctx.fillRect(w * 0.06, -h * 0.28, w * 0.21, h * 0.26);
    // Vest & jacket
    ctx.fillStyle = co.color;
    ctx.fillRect(-w * 0.34, -h * 0.56, w * 0.68, h * 0.29);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-w * 0.24, -h * 0.52, w * 0.48, h * 0.21);
    // Head (with helmet off if popped!)
    ctx.fillStyle = co.helmetPop ? '#28303d' : '#0f172a';
    ctx.beginPath(); ctx.arc(0, -h * 0.64, Math.max(2, w * 0.20), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBotSprite(b, sx, horizon, h, dist) {
    const role = b.role || 'assault';
    const heavyScale = role === 'heavy' ? 1.15 : role === 'recon' ? 0.94 : 1.0;
    const w = h * 0.48 * heavyScale;
    const feetY = horizon + h * 0.44;
    const bounce = Math.abs(Math.sin(b.stride)) * h * 0.022;
    const stride = Math.sin(b.stride) * h * 0.052;
    const hitWhite = b.hitFlash > 0;
    const flash = (normal) => hitWhite ? '#ffffff' : normal;

    const hipY = feetY - h * 0.38 - bounce * 0.5;
    const shoulderY = feetY - h * 0.72 - bounce;
    const neckY = shoulderY - h * 0.032;
    const headCenterY = neckY - h * 0.075;
    const hr = Math.max(3, h * 0.098 * (role === 'heavy' ? 1.08 : 1.0));

    // Helper: volumetric cylindrical shading gradient (left shadow -> bright round core -> right shadow)
    const cyl = (cx, halfW, dark, mid, hi) => {
      if (hitWhite) return '#ffffff';
      const g = ctx.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
      g.addColorStop(0, dark);
      g.addColorStop(0.32, hi);
      g.addColorStop(0.65, mid);
      g.addColorStop(1, dark);
      return g;
    };

    ctx.save();

    // Soft Ground Contact Shadow
    const shGrad = ctx.createRadialGradient(sx, feetY, 1, sx, feetY, Math.max(5, w * 0.66));
    shGrad.addColorStop(0, 'rgba(0,0,0,0.46)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(sx, feetY, Math.max(3, w * 0.62), Math.max(1.5, h * 0.06), 0, 0, Math.PI * 2);
    ctx.fill();

    // Athletic combat lean + directional hit stagger
    ctx.translate(sx, feetY);
    if (b.stagger > 0) ctx.rotate(b.stagger * 0.13);
    else if (role === 'recon') ctx.rotate(0.025);
    ctx.translate(0, -feetY);

    // --- Tactical Lv.2 / Lv.3 Backpack Silhouette peeking behind shoulders ---
    ctx.fillStyle = flash(role === 'heavy' ? '#334155' : role === 'recon' ? '#574c35' : '#26303f');
    ctx.fillRect(-w * 0.34, shoulderY - h * 0.05, w * 0.68, h * 0.28);
    // Tall comms radio whip antenna on pack
    ctx.fillStyle = flash('#0f172a');
    ctx.fillRect(-w * 0.29, shoulderY - h * 0.22, Math.max(1.4, w * 0.032), h * 0.20);
    ctx.fillStyle = '#ff4655';
    if (Math.sin(time * 5 + b.id) > 0.2) {
      ctx.beginPath(); ctx.arc(-w * 0.275, shoulderY - h * 0.22, Math.max(1.3, w * 0.026), 0, Math.PI * 2); ctx.fill();
    }

    // --- Volumetric Articulated Legs, Drop-Leg Holster, Strapped Knee Pads & Combat Boots ---
    const pantDark = role === 'recon' ? '#3b3526' : '#18202c';
    const pantMid  = role === 'recon' ? '#5a503a' : '#283548';
    const pantHi   = role === 'recon' ? '#786b4f' : '#3b4c66';

    const drawLeg = (side, swing) => {
      const lx = side * w * 0.165;
      const footLift = Math.max(0, swing * 0.72);
      const kneeY = hipY + h * 0.19 - footLift * 0.38;
      const bootY = feetY - footLift;
      // Thigh
      ctx.fillStyle = cyl(lx, w * 0.12, pantDark, pantMid, pantHi);
      ctx.beginPath();
      ctx.moveTo(lx - w * 0.13, hipY);
      ctx.lineTo(lx + w * 0.13, hipY);
      ctx.lineTo(lx + w * 0.105, kneeY);
      ctx.lineTo(lx - w * 0.105, kneeY);
      ctx.closePath();
      ctx.fill();
      // Drop-leg pistol holster strapped to right thigh
      if (side > 0) {
        ctx.fillStyle = flash('#0b0f17');
        ctx.fillRect(lx + w * 0.055, hipY + h * 0.04, w * 0.095, h * 0.115);
        ctx.fillRect(lx - w * 0.11, hipY + h * 0.06, w * 0.22, Math.max(1.5, h * 0.018));
      } else {
        // Left thigh utility pouch
        ctx.fillStyle = flash('#1e293b');
        ctx.fillRect(lx - w * 0.145, hipY + h * 0.05, w * 0.075, h * 0.08);
      }
      // Lower shin / trouser cuff
      ctx.fillStyle = cyl(lx, w * 0.10, '#121822', pantDark, pantMid);
      ctx.beginPath();
      ctx.moveTo(lx - w * 0.098, kneeY);
      ctx.lineTo(lx + w * 0.098, kneeY);
      ctx.lineTo(lx + w * 0.085, bootY - h * 0.05);
      ctx.lineTo(lx - w * 0.085, bootY - h * 0.05);
      ctx.closePath();
      ctx.fill();
      // Molded Knee Armor Shell + horizontal strap
      ctx.fillStyle = flash('#0b0f17');
      ctx.fillRect(lx - w * 0.095, kneeY - h * 0.01, w * 0.19, Math.max(1.5, h * 0.016));
      ctx.fillStyle = cyl(lx, w * 0.075, '#090d16', '#1e293b', '#475569');
      ctx.beginPath();
      ctx.ellipse(lx, kneeY, Math.max(2, w * 0.082), Math.max(2, h * 0.036), 0, 0, Math.PI * 2);
      ctx.fill();
      // Heavy Laced Combat Boot with rubber tread sole
      ctx.fillStyle = flash('#0b0f17');
      ctx.fillRect(lx - w * 0.10, bootY - h * 0.068, w * 0.225, Math.max(2.5, h * 0.068));
      ctx.fillStyle = '#334155';
      ctx.fillRect(lx - w * 0.10, bootY - h * 0.018, w * 0.225, Math.max(1.2, h * 0.018));
      ctx.fillStyle = '#475569';
      ctx.fillRect(lx - w * 0.04, bootY - h * 0.056, w * 0.08, Math.max(1, h * 0.012)); // lace highlight
    };
    drawLeg(-1, stride);
    drawLeg(1, -stride);

    // --- Tactical Utility Belt with Buckle & Belt Grenade ---
    ctx.fillStyle = flash('#0f172a');
    ctx.fillRect(-w * 0.29, hipY - h * 0.042, w * 0.58, Math.max(2.5, h * 0.065));
    ctx.fillStyle = flash('#94a3b8');
    ctx.fillRect(-w * 0.075, hipY - h * 0.034, w * 0.15, Math.max(1.8, h * 0.046));
    // Flashbang/frag grenade cylinder on left hip
    ctx.fillStyle = flash('#3f6212');
    ctx.fillRect(-w * 0.25, hipY - h * 0.03, w * 0.085, Math.max(2, h * 0.072));
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-w * 0.25, hipY - h * 0.015, w * 0.085, Math.max(1, h * 0.014));

    // --- Sculpted Torso, Combat Jacket & Class-Specific Gear ---
    ctx.fillStyle = cyl(0, w * 0.39, '#1b2432', '#334155', '#475569');
    ctx.beginPath();
    ctx.moveTo(-w * 0.40, shoulderY + h * 0.02);
    ctx.lineTo(w * 0.40, shoulderY + h * 0.02);
    ctx.lineTo(w * 0.275, hipY);
    ctx.lineTo(-w * 0.275, hipY);
    ctx.closePath();
    ctx.fill();

    // Squad accent trim across upper shoulders (Recon wears hooded desert cowl!)
    if (role === 'recon') {
      ctx.fillStyle = flash('#6b5b3e');
      ctx.beginPath();
      ctx.moveTo(-w * 0.44, shoulderY + h * 0.08);
      ctx.lineTo(-w * 0.26, shoulderY - h * 0.03);
      ctx.lineTo(w * 0.26, shoulderY - h * 0.03);
      ctx.lineTo(w * 0.44, shoulderY + h * 0.08);
      ctx.lineTo(w * 0.34, shoulderY + h * 0.24);
      ctx.lineTo(-w * 0.34, shoulderY + h * 0.24);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = flash(b.color);
      ctx.beginPath();
      ctx.moveTo(-w * 0.42, shoulderY + h * 0.02);
      ctx.lineTo(-w * 0.22, shoulderY - h * 0.015);
      ctx.lineTo(w * 0.22, shoulderY - h * 0.015);
      ctx.lineTo(w * 0.42, shoulderY + h * 0.02);
      ctx.lineTo(w * 0.33, shoulderY + h * 0.16);
      ctx.lineTo(-w * 0.33, shoulderY + h * 0.16);
      ctx.closePath();
      ctx.fill();
    }

    // --- Layered MOLLE Kevlar Plate Carrier Vest ---
    ctx.fillStyle = cyl(0, w * 0.27, '#090d16', '#1e293b', '#334155');
    ctx.beginPath();
    ctx.moveTo(-w * 0.28, shoulderY + h * 0.015);
    ctx.lineTo(w * 0.28, shoulderY + h * 0.015);
    ctx.lineTo(w * 0.24, hipY - h * 0.02);
    ctx.lineTo(-w * 0.24, hipY - h * 0.02);
    ctx.closePath();
    ctx.fill();
    // Glowing chest squad LED badge + walkie-talkie pocket
    ctx.fillStyle = flash(b.color);
    ctx.fillRect(-w * 0.19, shoulderY + h * 0.06, w * 0.10, Math.max(1.5, h * 0.022));
    ctx.fillStyle = flash('#090d16');
    ctx.fillRect(w * 0.09, shoulderY + h * 0.04, w * 0.11, Math.max(2, h * 0.08));
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(w * 0.11, shoulderY + h * 0.055, w * 0.03, Math.max(1, h * 0.015));
    // 3 sculpted magazine pouches with flap highlights
    for (let i = -1; i <= 1; i++) {
      const px = i * w * 0.145 - w * 0.058;
      ctx.fillStyle = flash('#1e293b');
      ctx.fillRect(px, shoulderY + h * 0.17, w * 0.116, Math.max(2.5, h * 0.112));
      ctx.fillStyle = flash('#475569');
      ctx.fillRect(px + w * 0.008, shoulderY + h * 0.176, w * 0.10, Math.max(1.2, h * 0.025));
      ctx.fillStyle = flash(b.color);
      ctx.fillRect(px + w * 0.02, shoulderY + h * 0.245, w * 0.075, Math.max(1, h * 0.014));
    }

    // --- Heavy Armored Shoulder Pauldrons & Volumetric Arms ---
    const pSize = role === 'heavy' ? 1.38 : 1.0;
    ctx.fillStyle = cyl(-w * 0.37, w * 0.11 * pSize, '#090d16', '#1e293b', '#475569');
    ctx.beginPath();
    ctx.ellipse(-w * 0.37, shoulderY + h * 0.055, Math.max(2.5, w * 0.11 * pSize), Math.max(2.5, h * 0.078 * pSize), 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cyl(w * 0.37, w * 0.11 * pSize, '#090d16', '#1e293b', '#475569');
    ctx.beginPath();
    ctx.ellipse(w * 0.37, shoulderY + h * 0.055, Math.max(2.5, w * 0.11 * pSize), Math.max(2.5, h * 0.078 * pSize), -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Left forearm reaching across to grip rifle
    ctx.fillStyle = cyl(-w * 0.35, w * 0.09, pantDark, pantMid, pantHi);
    ctx.fillRect(-w * 0.42, shoulderY + h * 0.08, w * 0.15, h * 0.19);
    ctx.fillRect(-w * 0.38, shoulderY + h * 0.18, w * 0.46, Math.max(2.5, h * 0.075));
    // Right trigger arm
    ctx.fillStyle = cyl(w * 0.33, w * 0.09, pantDark, pantMid, pantHi);
    ctx.fillRect(w * 0.26, shoulderY + h * 0.08, w * 0.15, h * 0.20);
    // Carbon Armored Tactical Gloves
    ctx.fillStyle = flash('#090d16');
    ctx.beginPath();
    ctx.arc(w * 0.06, shoulderY + h * 0.22, Math.max(2.2, w * 0.068), 0, Math.PI * 2);
    ctx.arc(w * 0.29, shoulderY + h * 0.24, Math.max(2.2, w * 0.068), 0, Math.PI * 2);
    ctx.fill();

    // --- Class-Specific Detailed Enemy Weapon ---
    const gx = -w * 0.04;
    const gy = shoulderY + h * 0.185;
    const barrelLen = role === 'recon' ? w * 0.44 : role === 'heavy' ? w * 0.28 : w * 0.26;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(gx - w * 0.12, gy, w * 0.60, Math.max(2.2, h * 0.056)); // receiver
    ctx.fillStyle = '#475569';
    ctx.fillRect(gx - w * 0.06, gy + h * 0.008, w * 0.36, Math.max(1.2, h * 0.016)); // top rail gleam
    ctx.fillStyle = '#111827';
    ctx.fillRect(gx + w * 0.48, gy + h * 0.012, barrelLen, Math.max(1.8, h * 0.026)); // barrel
    // Drum mag for Heavy, long box for Recon, curved STANAG for Assault
    if (role === 'heavy') {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(gx + w * 0.22, gy + h * 0.08, Math.max(3, w * 0.085), 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(gx + w * 0.18, gy + h * 0.055, w * 0.078, Math.max(2, h * 0.095));
    }
    // Optic (big telescopic scope on Recon!)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gx + w * 0.08, gy - h * 0.040, role === 'recon' ? w * 0.24 : w * 0.14, Math.max(1.8, h * 0.036));
    if (role === 'recon') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(gx + w * 0.30, gy - h * 0.036, w * 0.035, Math.max(1.5, h * 0.028));
    }
    const muzzleX = gx + w * 0.48 + barrelLen;
    const muzzleY = gy + h * 0.025;
    if (b.muzzle > 0) {
      ctx.save();
      ctx.translate(muzzleX, muzzleY);
      ctx.fillStyle = '#fffbeb';
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI * 0.25);
        ctx.fillRect(-h * 0.10, -h * 0.016, h * 0.20, h * 0.032);
      }
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(0, 0, Math.max(2.5, h * 0.055), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (b.aimFlash > 0) {
      // Tactical Red Laser Sight Telegraph so player can Q-Dash dodge!
      ctx.save();
      ctx.strokeStyle = 'rgba(255,42,60,0.45)';
      ctx.lineWidth = Math.max(1, h * 0.01);
      ctx.beginPath(); ctx.moveTo(muzzleX, muzzleY); ctx.lineTo(muzzleX + w * 0.65, muzzleY - h * 0.05); ctx.stroke();
      ctx.fillStyle = '#ff2a3c';
      ctx.beginPath(); ctx.arc(muzzleX, muzzleY, Math.max(2, h * 0.034), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // --- Tactical Shemagh / Neck Gaiter Scarf ---
    ctx.fillStyle = flash(role === 'heavy' ? '#0f172a' : role === 'recon' ? '#8c7853' : '#1f2937');
    ctx.fillRect(-w * 0.155, neckY - h * 0.018, w * 0.31, Math.max(2.5, h * 0.068));

    // --- Sculpted Head, Balaclava, Comms Headset + Boom Mic, FAST Helmet / Face Shield ---
    ctx.fillStyle = flash('#111827');
    ctx.beginPath(); ctx.arc(0, headCenterY, hr * 0.92, 0, Math.PI * 2); ctx.fill();
    // Comms headset ear-cups + curved boom microphone
    ctx.fillStyle = flash('#334155');
    ctx.fillRect(-hr * 1.22, headCenterY - hr * 0.24, hr * 0.36, hr * 0.68);
    ctx.fillRect(hr * 0.86, headCenterY - hr * 0.24, hr * 0.36, hr * 0.68);
    ctx.strokeStyle = flash('#64748b'); ctx.lineWidth = Math.max(1, hr * 0.1);
    ctx.beginPath(); ctx.moveTo(-hr * 0.9, headCenterY + hr * 0.28); ctx.lineTo(-hr * 0.18, headCenterY + hr * 0.42); ctx.stroke();

    // Class-specific Helmet / Hooded Cowl
    if (role === 'recon') {
      // Draped tactical desert hood / cowl
      ctx.fillStyle = flash('#6b5b3e');
      ctx.beginPath(); ctx.arc(0, headCenterY - hr * 0.08, hr * 1.18, Math.PI * 0.84, Math.PI * 2.16); ctx.closePath(); ctx.fill();
    } else {
      const hGrad = ctx.createRadialGradient(-hr * 0.32, headCenterY - hr * 0.68, hr * 0.1, 0, headCenterY - hr * 0.22, hr * 1.25);
      hGrad.addColorStop(0, hitWhite ? '#ffffff' : '#64748b');
      hGrad.addColorStop(0.45, hitWhite ? '#ffffff' : role === 'heavy' ? '#334155' : '#1e293b');
      hGrad.addColorStop(1, hitWhite ? '#ffffff' : '#090d16');
      ctx.fillStyle = hGrad;
      ctx.beginPath(); ctx.arc(0, headCenterY - hr * 0.10, hr * 1.09, Math.PI * 0.90, Math.PI * 2.10); ctx.closePath(); ctx.fill();
      // Forehead NVG Mount Bracket
      ctx.fillStyle = flash('#94a3b8');
      ctx.fillRect(-hr * 0.26, headCenterY - hr * 0.82, hr * 0.52, Math.max(1.8, hr * 0.30));
    }

    // Reflective Curved Visor Goggles / Heavy Ballistic Face Shield (Crisp Headshot Target!)
    const visH = role === 'heavy' ? hr * 0.66 : hr * 0.46;
    ctx.fillStyle = flash('#070b14');
    ctx.fillRect(-hr * 0.82, headCenterY - hr * 0.16, hr * 1.64, Math.max(2.2, visH));
    const visGrad = ctx.createLinearGradient(-hr * 0.72, headCenterY - hr * 0.12, hr * 0.72, headCenterY + visH * 0.7);
    visGrad.addColorStop(0, hitWhite ? '#ffffff' : b.color);
    visGrad.addColorStop(0.48, hitWhite ? '#ffffff' : '#fde047');
    visGrad.addColorStop(1, hitWhite ? '#ffffff' : b.color);
    ctx.fillStyle = visGrad;
    ctx.fillRect(-hr * 0.72, headCenterY - hr * 0.08, hr * 1.44, Math.max(1.8, visH * 0.65));
    // Crisp curved specular glare slash across goggles
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fillRect(-hr * 0.52, headCenterY - hr * 0.05, hr * 0.36, Math.max(1.1, visH * 0.24));
    ctx.fillRect(-hr * 0.10, headCenterY - hr * 0.05, hr * 0.12, Math.max(1.1, visH * 0.24));

    // --- Clean Segmented Health Bar + Class Pip + Codename ---
    if (dist < 17 && (b.hp < b.maxHp || dist < 11)) {
      const bw = Math.max(34, w * 1.0);
      const bx = -bw * 0.5;
      const by = headCenterY - hr * 1.5 - 10;
      ctx.fillStyle = 'rgba(8,12,20,0.82)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      const fillFrac = Math.max(0, b.hp / b.maxHp);
      ctx.fillStyle = role === 'heavy' ? '#f59e0b' : b.hp > b.maxHp * 0.45 ? '#ef4444' : '#f43f5e';
      ctx.fillRect(bx, by, bw * fillFrac, 5);
      // Subtle segment notches
      ctx.fillStyle = 'rgba(8,12,20,0.65)';
      ctx.fillRect(bx + bw * 0.33, by, 1.2, 5);
      ctx.fillRect(bx + bw * 0.66, by, 1.2, 5);
      if (dist < 12 && h > 48) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '900 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        const tag = role === 'heavy' ? `[HVY] ${b.name}` : role === 'recon' ? `[SNP] ${b.name}` : b.name;
        ctx.fillText(tag, 0, by - 4);
      }
    }

    ctx.restore();
  }

  function drawLootSprite(l, sx, horizon, h) {
    const sz = Math.max(6, Math.min(80, h * 0.26));
    const bob = Math.sin(l.bob) * sz * 0.15;
    const y = horizon + h * 0.32 + bob;
    const col = l.type === 'med' ? '#10b981' : l.type === 'armor' ? '#38bdf8' : '#f5b942';
    ctx.save();
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.26;
    ctx.beginPath();
    ctx.arc(sx, y, sz * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = col;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.fillRect(sx - sz * 0.5, y - sz * 0.45, sz, sz * 0.85);
    ctx.strokeRect(sx - sz * 0.5, y - sz * 0.45, sz, sz * 0.85);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(8, Math.floor(sz * 0.52))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(l.type === 'med' ? '+' : l.type === 'armor' ? 'A' : '•', sx, y - sz * 0.02);
    ctx.restore();
  }

  function drawSmokeSprite(s, sx, horizon, h) {
    const rad = Math.max(12, Math.min(viewH * 0.85, h * s.r * 0.58));
    const fade = Math.min(1, s.life * 0.5);
    ctx.save();
    const sg = ctx.createRadialGradient(sx, horizon, rad * 0.12, sx, horizon, rad);
    sg.addColorStop(0, `rgba(215, 225, 235, ${0.92 * fade})`);
    sg.addColorStop(0.65, `rgba(175, 190, 208, ${0.72 * fade})`);
    sg.addColorStop(1, 'rgba(175, 190, 208, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, horizon, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWeaponModel(w) {
    // True 3D One-Point Perspective First-Person Weapon Renderer
    // Gun points STRAIGHT FORWARD into the center crosshair (Valorant / PUBG / CS2 stance)!
    const pal = MAP_THEMES[save.map] || MAP_THEMES.dust;
    const breathX = Math.sin(time * 1.7) * 0.0028;
    const breathY = Math.cos(time * 2.3) * 0.0026;
    const bobX = Math.cos(player.bobPhase * 0.5) * 0.009 * player.bobAmp;
    const bobY = Math.abs(Math.sin(player.bobPhase)) * 0.0085 * player.bobAmp;
    const reloadT = player.reloading ? (1 - player.reloadTimer / w.reloadTime) : 0;
    const reloadDip = player.reloading ? Math.sin(reloadT * Math.PI) * 0.095 : 0;
    const reloadRoll = player.reloading ? Math.sin(reloadT * Math.PI) * 0.24 : 0;
    const kickZ = player.recoilOffset * 0.0024;
    const kickPitch = player.recoilOffset * 0.0035;

    // Camera-relative gun mount: hip-fire sits cleanly bottom-right, pointing straight at crosshair!
    const ox = (ads ? 0.0 : 0.145) + bobX + breathX;
    const oy = (ads ? -0.105 : -0.145) - bobY + breathY - reloadDip;
    const oz = -kickZ;
    const yawIn = ads ? 0.0 : -0.115; // subtle toe-in straight onto center crosshair dot
    const pitchUp = kickPitch + (player.reloading ? -0.18 * Math.sin(reloadT * Math.PI) : 0);
    const rollAng = strafeTilt * 0.65 + reloadRoll;

    const focal = viewH * 0.94;
    const vpX = viewW * 0.5;
    const vpY = viewH * 0.5;

    const cosY = Math.cos(yawIn), sinY = Math.sin(yawIn);
    const cosP = Math.cos(pitchUp), sinP = Math.sin(pitchUp);
    const cosR = Math.cos(rollAng), sinR = Math.sin(rollAng);

    // Transform local gun point (x=right, y=up, z=forward) -> screen {x, y, z}
    const proj = (lx, ly, lz) => {
      // Roll
      let x = lx * cosR - ly * sinR;
      let y = lx * sinR + ly * cosR;
      let z = lz;
      // Pitch up (muzzle lifts)
      const y1 = y * cosP + z * sinP;
      const z1 = -y * sinP + z * cosP;
      y = y1; z = z1;
      // Slight yaw inward toward crosshair
      const x2 = x * cosY + z * sinY;
      const z2 = -x * sinY + z * cosY;
      x = x2; z = z2;
      // Translate to weapon mount relative to eye
      const wx = x + ox;
      const wy = y + oy;
      const wz = Math.max(0.12, z + oz);
      return {
        x: vpX + (wx / wz) * focal,
        y: vpY - (wy / wz) * focal,
        z: wz
      };
    };

    const faces = [];
    const addBox = (cx, cy, cz, bw, bh, bl, cols, stroke = null) => {
      const x0 = cx - bw * 0.5, x1 = cx + bw * 0.5;
      const y0 = cy - bh * 0.5, y1 = cy + bh * 0.5;
      const z0 = cz, z1 = cz + bl;
      const c = [
        proj(x0, y0, z0), proj(x1, y0, z0), proj(x1, y1, z0), proj(x0, y1, z0), // back (0..3)
        proj(x0, y0, z1), proj(x1, y0, z1), proj(x1, y1, z1), proj(x0, y1, z1)  // front (4..7)
      ];
      const pushFace = (idx, fill, isGlass = false) => {
        if (!fill) return;
        const pts = idx.map(k => c[k]);
        const avgZ = (pts[0].z + pts[1].z + pts[2].z + pts[3].z) * 0.25;
        faces.push({ pts, fill, avgZ, stroke, isGlass });
      };
      pushFace([3, 2, 6, 7], cols.top);
      pushFace([0, 1, 5, 4], cols.bot);
      pushFace([0, 3, 7, 4], cols.left);
      pushFace([1, 2, 6, 5], cols.right);
      pushFace([0, 1, 2, 3], cols.back);
      pushFace([4, 5, 6, 7], cols.front);
    };

    const keyLight = pal.isNight ? '#4c5b75' : pal.name === 'CARGO BAY' ? '#6b7280' : '#737c8c';
    const steelBody = {
      top: keyLight,
      left: '#3b4454',
      right: '#1e2430',
      back: '#28303d',
      bot: '#10141c',
      front: '#0f131a'
    };
    const darkMetal = {
      top: '#384152',
      left: '#232a36',
      right: '#141820',
      back: '#1a202b',
      bot: '#0a0d12',
      front: '#090c10'
    };
    const accentCols = {
      top: w.color,
      left: w.color,
      right: '#7f1d1d',
      back: w.color,
      bot: '#111827',
      front: w.color
    };

    // Draw gloved forearm + sleeve behind weapon first (from lower-left & lower-right screen corners)
    const drawArm3D = (handX, handY, handZ, shoulderX, shoulderY, shoulderZ, rHand) => {
      const hPt = proj(handX, handY, handZ);
      const sPt = proj(shoulderX, shoulderY, shoulderZ);
      const ang = Math.atan2(sPt.y - hPt.y, sPt.x - hPt.x);
      const len = Math.hypot(sPt.x - hPt.x, sPt.y - hPt.y);
      const thick = Math.max(24, (rHand / hPt.z) * focal * 2.1);

      ctx.save();
      ctx.translate(hPt.x, hPt.y);
      ctx.rotate(ang);
      // Sleeve extending naturally toward edge of screen
      const sg = ctx.createLinearGradient(0, -thick * 0.5, 0, thick * 0.5);
      sg.addColorStop(0, '#334155');
      sg.addColorStop(0.5, '#1e293b');
      sg.addColorStop(1, '#0f172a');
      ctx.fillStyle = sg;
      ctx.fillRect(0, -thick * 0.52, len + 180, thick * 1.04);
      // Wrist velcro cuff
      ctx.fillStyle = '#090d16';
      ctx.fillRect(thick * 0.25, -thick * 0.56, thick * 0.34, thick * 1.12);
      // Armored glove hand gripping weapon
      ctx.fillStyle = '#181f2c';
      ctx.beginPath();
      ctx.arc(0, 0, thick * 0.56, 0, Math.PI * 2);
      ctx.fill();
      // Subtle carbon knuckle band
      ctx.fillStyle = '#334155';
      ctx.fillRect(-thick * 0.22, -thick * 0.38, thick * 0.44, thick * 0.20);
      ctx.restore();
    };

    const magDrop = player.reloading ? Math.sin(reloadT * Math.PI) * 0.14 : 0;
    let muzzleZ = 0.88;
    let muzzleFlareR = 46;

    if (w.id === 1) {
      // ==================== APEX-50 SNIPER (True Forward 3D!) ====================
      muzzleZ = 1.18;
      muzzleFlareR = 64;
      const chassisCols = {
        top: '#606d5b', left: '#465242', right: '#293026',
        back: '#343d31', bot: '#1a2018', front: '#1a2018'
      };
      // Heavy olive-graphite stock & receiver
      addBox(0, -0.025, 0.20, 0.068, 0.072, 0.46, chassisCols);
      // Gold accent side trim
      addBox(-0.035, -0.022, 0.24, 0.004, 0.012, 0.34, accentCols);
      // Long fluted heavy barrel converging straight at crosshair
      addBox(0, 0.002, 0.66, 0.026, 0.026, 0.46, steelBody);
      // Heavy double-baffle muzzle brake
      addBox(0, 0.002, 1.11, 0.038, 0.036, 0.07, darkMetal);
      // Dual scope rings
      addBox(0, 0.030, 0.36, 0.032, 0.034, 0.025, darkMetal);
      addBox(0, 0.030, 0.50, 0.032, 0.034, 0.025, darkMetal);
      // Large telescopic sniper scope body + ocular bell
      addBox(0, 0.056, 0.30, 0.044, 0.044, 0.08, darkMetal);
      addBox(0, 0.056, 0.38, 0.034, 0.034, 0.20, steelBody);
      addBox(0, 0.056, 0.58, 0.048, 0.048, 0.07, darkMetal);
      // Scope elevation turret
      addBox(0, 0.080, 0.44, 0.020, 0.016, 0.024, darkMetal);
      // Animated bolt handle sticking out right side
      const boltPull = boltAnim > 0 ? Math.sin(boltAnim * Math.PI) * 0.065 : 0;
      addBox(0.048, 0.004, 0.30 - boltPull, 0.036, 0.010, 0.012, { top: '#cbd5e1', left: '#94a3b8', right: '#475569', back: '#94a3b8', bot: '#334155', front: '#cbd5e1' });
      // Magazine
      addBox(0, -0.095 - magDrop, 0.40, 0.034, 0.078, 0.09, darkMetal);

    } else if (w.id === 2) {
      // ==================== VIPER-SMG (True Forward 3D!) ====================
      muzzleZ = 0.74;
      muzzleFlareR = 38;
      // Compact boxy receiver
      addBox(0, -0.018, 0.22, 0.062, 0.068, 0.34, steelBody);
      // Cyan racing stripe along left side
      addBox(-0.032, -0.018, 0.24, 0.004, 0.012, 0.28, accentCols);
      // Top rail + compact red dot sight
      addBox(0, 0.022, 0.24, 0.026, 0.012, 0.26, darkMetal);
      addBox(0, 0.040, 0.31, 0.036, 0.028, 0.05, darkMetal);
      // Stubby suppressor pointing straight ahead
      addBox(0, -0.004, 0.56, 0.034, 0.034, 0.17, darkMetal);
      // Angled SMG magazine
      addBox(0, -0.105 - magDrop, 0.41, 0.024, 0.105, 0.046, darkMetal);

    } else {
      // ==================== PHANTOM-7 RIFLE (True Forward 3D!) ====================
      muzzleZ = 0.96;
      muzzleFlareR = 48;
      // Main receiver (rear close to player -> slimming forward to barrel)
      addBox(0, -0.022, 0.20, 0.066, 0.066, 0.30, steelBody);
      // Ventilated handguard extending forward
      addBox(0, -0.016, 0.50, 0.050, 0.050, 0.26, darkMetal);
      // Crisp crimson/accent stripe along left face
      addBox(-0.034, -0.024, 0.22, 0.004, 0.011, 0.26, accentCols);
      addBox(-0.026, -0.020, 0.50, 0.004, 0.009, 0.24, accentCols);
      // Top Picatinny Rail ridges receding toward crosshair
      addBox(0, 0.014, 0.20, 0.028, 0.008, 0.54, darkMetal);
      for (let rz = 0.22; rz < 0.72; rz += 0.048) {
        addBox(0, 0.020, rz, 0.026, 0.005, 0.016, steelBody);
      }
      // Suppressed barrel sticking cleanly forward toward target
      addBox(0, -0.006, 0.76, 0.028, 0.028, 0.19, darkMetal);
      addBox(0, -0.006, 0.80, 0.031, 0.031, 0.014, steelBody);
      addBox(0, -0.006, 0.87, 0.031, 0.031, 0.014, steelBody);
      // Ribbed Magazine dropping down on reload
      addBox(0, -0.105 - magDrop, 0.43, 0.028, 0.105, 0.062, darkMetal);
      // EOTech Holographic Reflex Sight Hood (Rear face open glass with floating red reticle!)
      addBox(-0.024, 0.044, 0.28, 0.007, 0.038, 0.075, darkMetal); // left wall
      addBox(0.024, 0.044, 0.28, 0.007, 0.038, 0.075, darkMetal);  // right wall
      addBox(0, 0.064, 0.28, 0.055, 0.007, 0.075, steelBody);      // top hood
      addBox(0, 0.026, 0.28, 0.055, 0.010, 0.085, darkMetal);      // base riser
      // Subtle translucent tinted sight glass inside hood
      const gPts = [
        proj(-0.020, 0.031, 0.31), proj(0.020, 0.031, 0.31),
        proj(0.020, 0.059, 0.31), proj(-0.020, 0.059, 0.31)
      ];
      faces.push({ pts: gPts, fill: 'rgba(56, 189, 248, 0.18)', avgZ: gPts[0].z - 0.01, isGlass: true });
    }

    // Draw Left Support Arm reaching cleanly underneath handguard
    drawArm3D(-0.025, -0.062, w.id === 2 ? 0.46 : 0.56, -0.34, -0.34, 0.20, 0.024);

    // Painter-sort all 3D weapon faces far -> near!
    faces.sort((a, b) => b.avgZ - a.avgZ);

    ctx.save();
    for (const f of faces) {
      ctx.beginPath();
      ctx.moveTo(f.pts[0].x, f.pts[0].y);
      ctx.lineTo(f.pts[1].x, f.pts[1].y);
      ctx.lineTo(f.pts[2].x, f.pts[2].y);
      ctx.lineTo(f.pts[3].x, f.pts[3].y);
      ctx.closePath();
      ctx.fillStyle = f.fill;
      ctx.fill();
      if (!f.isGlass) {
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    // Crisp glowing red reticle floating inside the forward-facing holographic optic!
    if (w.id === 0 || w.id === 2) {
      const rp = proj(0, w.id === 0 ? 0.045 : 0.042, 0.31);
      ctx.strokeStyle = '#ff4655';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, w.id === 0 ? 6 : 3.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff4655';
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Right Trigger Arm gripping back receiver/pistol grip
    drawArm3D(0.032, -0.068, 0.27, 0.34, -0.36, 0.16, 0.026);

    // Muzzle Flash bursting straight out of the 3D barrel tip!
    if (muzzleFlash > 0) {
      const mp = proj(0, -0.004, muzzleZ);
      ctx.save();
      ctx.translate(mp.x, mp.y);
      const mg = ctx.createRadialGradient(0, 0, 3, 0, 0, muzzleFlareR * 1.9);
      mg.addColorStop(0, 'rgba(255,252,215,0.96)');
      mg.addColorStop(0.38, 'rgba(251,146,60,0.68)');
      mg.addColorStop(1, 'rgba(251,146,60,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, 0, muzzleFlareR * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate(i * (Math.PI / 3) + muzzleFlash * 18);
        ctx.beginPath();
        ctx.moveTo(0, -muzzleFlareR * 0.22);
        ctx.lineTo(muzzleFlareR * (i % 2 === 0 ? 1.5 : 0.9), 0);
        ctx.lineTo(0, muzzleFlareR * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function renderMinimap() {
    if (!mmCtx || !zone) return;
    const S = 144;
    const cell = S / MAP_SIZE;
    mmCtx.clearRect(0, 0, S, S);
    mmCtx.fillStyle = 'rgba(10,16,26,0.88)';
    mmCtx.fillRect(0, 0, S, S);

    // Walls
    mmCtx.fillStyle = 'rgba(226,232,240,0.42)';
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        if (mapGrid[y][x] > 0) mmCtx.fillRect(x * cell, y * cell, cell, cell);
      }
    }

    // Loot blips
    mmCtx.fillStyle = '#10b981';
    for (const l of loot) {
      if (!l.alive) continue;
      mmCtx.fillRect(l.x * cell - 1.5, l.y * cell - 1.5, 3, 3);
    }

    // Smoke circles
    mmCtx.fillStyle = 'rgba(226,232,240,0.55)';
    for (const sm of smokes) {
      mmCtx.beginPath();
      mmCtx.arc(sm.x * cell, sm.y * cell, Math.max(2, sm.r * cell), 0, Math.PI * 2);
      mmCtx.fill();
    }

    // Next White Safe Zone
    mmCtx.strokeStyle = 'rgba(255,255,255,0.65)';
    mmCtx.lineWidth = 1.2;
    mmCtx.setLineDash([3, 3]);
    mmCtx.beginPath();
    mmCtx.arc(zone.targetX * cell, zone.targetY * cell, Math.max(2, zone.targetR * cell), 0, Math.PI * 2);
    mmCtx.stroke();
    mmCtx.setLineDash([]);

    // Active Blue Zone
    mmCtx.strokeStyle = '#38bdf8';
    mmCtx.lineWidth = 2;
    mmCtx.beginPath();
    mmCtx.arc(zone.x * cell, zone.y * cell, Math.max(2, zone.r * cell), 0, Math.PI * 2);
    mmCtx.stroke();

    // Nearby / Firing Enemy Dots
    mmCtx.fillStyle = '#ff4655';
    for (const b of bots) {
      if (!b.alive) continue;
      const d = Math.hypot(b.x - player.x, b.y - player.y);
      if (d < 9.5 || b.radarReveal > 0) {
        mmCtx.beginPath();
        mmCtx.arc(b.x * cell, b.y * cell, 2.8, 0, Math.PI * 2);
        mmCtx.fill();
      }
    }

    // Player view cone + marker
    const px = player.x * cell, py = player.y * cell;
    mmCtx.fillStyle = 'rgba(74, 222, 128, 0.25)';
    mmCtx.beginPath();
    mmCtx.moveTo(px, py);
    mmCtx.arc(px, py, 18, player.angle - 0.5, player.angle + 0.5);
    mmCtx.closePath();
    mmCtx.fill();

    mmCtx.fillStyle = '#4ade80';
    mmCtx.beginPath();
    mmCtx.arc(px, py, 3.6, 0, Math.PI * 2);
    mmCtx.fill();
  }

  // --- Pointer Lock & Controls ---
  function requestLock() {
    try {
      if (canvas.requestPointerLock && !isTouch) {
        canvas.requestPointerLock();
      }
    } catch (_) {}
  }

  function exitPointerLock() {
    try {
      if (document.exitPointerLock && document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch (_) {}
  }

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === canvas;
    if (lockToast) {
      lockToast.classList.toggle('hidden', mode !== 'playing' || pointerLocked || isTouch);
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (mode !== 'playing') return;
    const sens = ads ? 0.0014 : 0.0028;
    if (pointerLocked) {
      player.angle += (e.movementX || 0) * sens;
      player.pitch = Math.max(-0.42, Math.min(0.42, player.pitch - (e.movementY || 0) * sens * 0.65));
    } else if (isDragging) {
      player.angle += (e.clientX - dragLastX) * sens * 1.4;
      player.pitch = Math.max(-0.42, Math.min(0.42, player.pitch - (e.clientY - dragLastY) * sens * 0.9));
      dragLastX = e.clientX;
      dragLastY = e.clientY;
    }
  });

  canvas.addEventListener('mousedown', (e) => {
    if (mode !== 'playing') return;
    window.TacFX.unlock();
    if (e.button === 2) {
      ads = !ads;
      return;
    }
    if (!pointerLocked) {
      requestLock();
      isDragging = true;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
    }
    firing = true;
    fireWeapon();
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      firing = false;
      isDragging = false;
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('wheel', (e) => {
    if (mode !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    switchWeapon((player.weaponIdx + dir + WEAPONS.length) % WEAPONS.length);
  });

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (mode !== 'playing') {
      if (e.code === 'Space' && mode === 'ended') startMatch();
      if (e.code === 'Escape' && mode === 'paused') resumeMatch();
      return;
    }
    if (e.code === 'Digit1') switchWeapon(0);
    else if (e.code === 'Digit2') switchWeapon(1);
    else if (e.code === 'Digit3') switchWeapon(2);
    else if (e.code === 'KeyR') startReload();
    else if (e.code === 'KeyQ') triggerDash();
    else if (e.code === 'KeyE') triggerSmoke();
    else if (e.code === 'KeyF') useMedkit();
    else if (e.code === 'Space') {
      e.preventDefault();
      if (player.z === 0) player.vz = 6.2;
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      pauseMatch();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // Mobile Touch Look & Joystick
  let lookTouchId = null, lookX = 0, lookY = 0;
  canvas.addEventListener('touchstart', (e) => {
    if (mode !== 'playing') return;
    window.TacFX.unlock();
    for (const t of e.changedTouches) {
      if (t.clientX > viewW * 0.42 && lookTouchId === null) {
        lookTouchId = t.identifier;
        lookX = t.clientX;
        lookY = t.clientY;
      }
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    if (mode !== 'playing') return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        player.angle += (t.clientX - lookX) * 0.0055;
        player.pitch = Math.max(-0.38, Math.min(0.38, player.pitch - (t.clientY - lookY) * 0.003));
        lookX = t.clientX;
        lookY = t.clientY;
      }
    }
  }, { passive: true });
  window.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) lookTouchId = null;
    }
  });

  const joyMove = document.getElementById('joy-move');
  const joyKnob = document.getElementById('joy-knob');
  if (joyMove && joyKnob) {
    let jid = null;
    const updateJoy = (t) => {
      const rect = joyMove.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = t.clientX - cx;
      const dy = t.clientY - cy;
      const d = Math.hypot(dx, dy);
      const maxR = rect.width * 0.36;
      const clamped = Math.min(d, maxR);
      const nx = d > 0 ? dx / d : 0;
      const ny = d > 0 ? dy / d : 0;
      joyVecX = nx * (clamped / maxR);
      joyVecY = ny * (clamped / maxR);
      joyKnob.style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`;
    };
    joyMove.addEventListener('touchstart', (e) => { jid = e.changedTouches[0].identifier; updateJoy(e.changedTouches[0]); }, { passive: true });
    joyMove.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === jid) updateJoy(t); }, { passive: true });
    joyMove.addEventListener('touchend', () => { jid = null; joyVecX = 0; joyVecY = 0; joyKnob.style.transform = ''; });
  }

  const tFire = document.getElementById('t-fire');
  if (tFire) {
    tFire.addEventListener('touchstart', (e) => { e.preventDefault(); firing = true; fireWeapon(); });
    tFire.addEventListener('touchend', () => { firing = false; });
  }
  const tAds = document.getElementById('t-ads');
  if (tAds) tAds.addEventListener('click', () => { ads = !ads; });
  const tReload = document.getElementById('t-reload');
  if (tReload) tReload.addEventListener('click', startReload);
  const tDash = document.getElementById('t-dash');
  if (tDash) tDash.addEventListener('click', triggerDash);
  const tSmoke = document.getElementById('t-smoke');
  if (tSmoke) tSmoke.addEventListener('click', triggerSmoke);

  // --- UI Flow ---
  function startMatch() {
    window.TacFX.unlock();
    window.TacFX.playClick();
    screenStart.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenEnd.classList.add('hidden');
    hud.classList.remove('hidden');
    crosshair.classList.remove('hidden');
    if (isTouch) touchUi.classList.remove('hidden');
    else lockToast.classList.remove('hidden');
    mode = 'playing';
    initMatch(false);
    updateWeaponTabs();
    requestLock();
    pokiCall('gameplayStart');
  }

  function pauseMatch() {
    if (mode !== 'playing') return;
    mode = 'paused';
    firing = false;
    ads = false;
    exitPointerLock();
    screenPause.classList.remove('hidden');
    lockToast.classList.add('hidden');
    pokiCall('gameplayStop');
  }

  function resumeMatch() {
    if (mode !== 'paused') return;
    mode = 'playing';
    screenPause.classList.add('hidden');
    if (!isTouch) lockToast.classList.remove('hidden');
    requestLock();
    pokiCall('gameplayStart');
  }

  function goHome() {
    mode = 'menu';
    firing = false;
    ads = false;
    exitPointerLock();
    hud.classList.add('hidden');
    crosshair.classList.add('hidden');
    sniperScope.classList.add('hidden');
    touchUi.classList.add('hidden');
    lockToast.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenEnd.classList.add('hidden');
    screenStart.classList.remove('hidden');
    initMatch(true);
    updateMenuStats();
    pokiCall('gameplayStop');
  }

  function syncMuteUI() {
    const m = window.TacFX.muted;
    document.querySelectorAll('.svg-sound-on').forEach(el => el.classList.toggle('hidden', m));
    document.querySelectorAll('.svg-sound-off').forEach(el => el.classList.toggle('hidden', !m));
  }

  document.getElementById('btn-play').addEventListener('click', startMatch);
  document.getElementById('btn-again').addEventListener('click', startMatch);
  document.getElementById('btn-resume').addEventListener('click', resumeMatch);
  document.getElementById('btn-pause-restart').addEventListener('click', startMatch);
  document.getElementById('btn-pause-home').addEventListener('click', goHome);
  document.getElementById('btn-end-home').addEventListener('click', goHome);

  document.getElementById('btn-mute').addEventListener('click', () => {
    window.TacFX.toggleMute();
    syncMuteUI();
  });
  document.getElementById('btn-menu-mute').addEventListener('click', () => {
    window.TacFX.toggleMute();
    syncMuteUI();
  });

  document.querySelectorAll('.map-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      window.TacFX.playClick();
      save.map = btn.getAttribute('data-map') || 'dust';
      document.querySelectorAll('.map-btn').forEach(b => b.classList.toggle('active', b === btn));
      persistSave();
      initMatch(true);
    });
  });

  // Restore saved map button state
  document.querySelectorAll('.map-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-map') === save.map);
  });

  // --- Main Animation Loop (requestAnimationFrame FIRST so loop can never die!) ---
  let lastTs = performance.now();
  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
  }

  syncMuteUI();
  updateMenuStats();
  initMatch(true);
  requestAnimationFrame(loop);
})();
