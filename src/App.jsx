import React, { useState, useEffect, useRef, useCallback } from 'react';

// --- Utility Functions ---
const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 150, b: 255 };
};

// --- Canvas Background Renderers ---

// 1. Liquid Metal Globs
class LiquidBlob {
  constructor(w, h, index) {
    this.index = index;
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.baseVx = (Math.random() - 0.5) * 1.5;
    this.baseVy = (Math.random() - 0.5) * 1.5;
    this.vx = this.baseVx;
    this.vy = this.baseVy;
    this.baseRadius = Math.random() * 200 + 150; 
  }
  update(w, h, mouse, cursorReact, speedMult) {
    let targetVx = this.baseVx * speedMult;
    let targetVy = this.baseVy * speedMult;

    if (cursorReact) {
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 350) {
        const force = (350 - dist) / 350;
        this.vx += (dx / dist) * force * 0.8;
        this.vy += (dy / dist) * force * 0.8;
      }
    }

    // Smooth friction back to target velocity
    this.vx += (targetVx - this.vx) * 0.05;
    this.vy += (targetVy - this.vy) * 0.05;

    this.x += this.vx;
    this.y += this.vy;

    // Boundary bounces
    if (this.x < -this.baseRadius) this.vx = Math.abs(this.vx);
    if (this.x > w + this.baseRadius) this.vx = -Math.abs(this.vx);
    if (this.y < -this.baseRadius) this.vy = Math.abs(this.vy);
    if (this.y > h + this.baseRadius) this.vy = -Math.abs(this.vy);
  }
  draw(ctx, rgb1, rgb2, sizeMult) {
    const radius = this.baseRadius * sizeMult;
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, radius);
    const rgb = this.index % 2 === 0 ? rgb1 : rgb2;
    
    grad.addColorStop(0, `rgba(255, 255, 255, 0.9)`);
    grad.addColorStop(0.3, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.7)`);
    grad.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`);
    
    ctx.beginPath();
    ctx.fillStyle = grad;
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// 2. Neon Waves
class Wave {
  constructor(yOffset, amplitude, frequency, speed, opacity) {
    this.yOffset = yOffset;
    this.baseAmplitude = amplitude;
    this.frequency = frequency;
    this.baseSpeed = speed;
    this.opacity = opacity;
    this.phase = Math.random() * Math.PI * 2;
  }
  update(speedMult) {
    this.phase += this.baseSpeed * speedMult;
  }
  draw(ctx, w, h, rgb, mouse, cursorReact, ampMult) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    const currentAmp = this.baseAmplitude * ampMult;
    
    for (let x = 0; x <= w; x += 10) {
      let y = Math.sin(x * this.frequency + this.phase) * currentAmp + this.yOffset;
      
      // Cursor distortion
      if (cursorReact) {
        let dx = x - mouse.x;
        let dy = y - mouse.y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 250) {
          let force = (250 - dist) / 250;
          y += force * 60 * (dy > 0 ? 1 : -1); // Ripple bends away from mouse
        }
      }
      
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.opacity})`;
    ctx.fill();
  }
}

// 3. Stardust (Particles)
class Star {
  constructor(w, h) {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.size = Math.random() * 2 + 0.5;
    this.baseVx = (Math.random() - 0.5) * 0.5;
    this.baseVy = (Math.random() - 0.5) * 0.5;
    this.vx = this.baseVx;
    this.vy = this.baseVy;
    this.opacity = Math.random();
    this.fade = (Math.random() - 0.5) * 0.02;
  }
  update(w, h, mouse, cursorReact, speedMult) {
    let targetVx = this.baseVx * speedMult;
    let targetVy = this.baseVy * speedMult;

    if (cursorReact) {
      let dx = this.x - mouse.x;
      let dy = this.y - mouse.y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 150) {
        let force = (150 - dist) / 150;
        this.vx += (dx / dist) * force * 1.5;
        this.vy += (dy / dist) * force * 1.5;
      }
    }

    this.vx += (targetVx - this.vx) * 0.05;
    this.vy += (targetVy - this.vy) * 0.05;

    this.x += this.vx;
    this.y += this.vy;
    this.opacity += this.fade;
    
    if (this.opacity >= 1 || this.opacity <= 0) this.fade *= -1;
    if (this.x < 0) this.x = w;
    if (this.x > w) this.x = 0;
    if (this.y < 0) this.y = h;
    if (this.y > h) this.y = 0;
  }
  draw(ctx, rgb) {
    ctx.beginPath();
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.opacity})`;
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default function App() {
  // --- Core State ---
  const [menuVisible, setMenuVisible] = useState(true);
  const [bgType, setBgType] = useState('liquid');
  const [cursorReact, setCursorReact] = useState(true);
  const [wakeLockEnabled, setWakeLockEnabled] = useState(false);
  const [wakeLockSupported, setWakeLockSupported] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);

  // --- Per-Theme Settings State ---
  const [settings, setSettings] = useState({
    liquid: { color1: '#00e5ff', color2: '#ff00e5', speed: 1, size: 1, count: 15 },
    waves: { color1: '#00e5ff', speed: 1, amplitude: 1 },
    stardust: { color1: '#ffffff', speed: 1, density: 200 }
  });

  // --- Refs ---
  const canvasRef = useRef(null);
  const wakeLockRef = useRef(null);
  const animationFrameRef = useRef(null);
  const entitiesRef = useRef([]);
  const mouseRef = useRef({ x: -1000, y: -1000 }); // Stores active mouse coordinates

  // --- Interaction Logic ---
  useEffect(() => {
    let timeoutId;
    const handlePointerMove = (e) => {
      // Update coordinates
      if (e.clientX !== undefined) {
        mouseRef.current = { x: e.clientX, y: e.clientY };
      } else if (e.touches && e.touches.length > 0) {
        mouseRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }

      setMenuVisible(true);
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setMenuVisible(false);
        // Reset mouse pos off-screen when inactive so fx dissipate naturally
        mouseRef.current = { x: -1000, y: -1000 };
      }, 3000); 
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('touchmove', handlePointerMove);
    window.addEventListener('touchstart', handlePointerMove);
    
    timeoutId = setTimeout(() => setMenuVisible(false), 3000);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchstart', handlePointerMove);
      clearTimeout(timeoutId);
    };
  }, []);

  // --- Wake Lock Logic ---
  useEffect(() => {
    if (!('wakeLock' in navigator)) setWakeLockSupported(false);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleWakeLock = async () => {
    if (wakeLockEnabled) {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
          wakeLockRef.current = null;
          setWakeLockEnabled(false);
          showToast("Screen timeout restored to normal.");
        } catch (err) {}
      }
    } else {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        setWakeLockEnabled(true);
        showToast("Screen will stay awake.");
        
        wakeLockRef.current.addEventListener('release', () => {
          if (document.visibilityState === 'visible' && wakeLockEnabled) {
            toggleWakeLock();
          } else {
            setWakeLockEnabled(false);
          }
        });
      } catch (err) {
        showToast("Wake Lock denied by browser.");
        setWakeLockEnabled(false);
      }
    }
  };

  // --- Theme Update Handlers ---
  const updateSetting = (theme, key, value) => {
    setSettings(prev => ({ ...prev, [theme]: { ...prev[theme], [key]: value } }));
  };

  // Synchronizes entity counts without destroying existing ones
  const syncEntities = useCallback((w, h) => {
    const config = settings[bgType];
    const currentLen = entitiesRef.current.length;

    if (bgType === 'liquid') {
      const target = config.count;
      if (currentLen < target) {
        for (let i = currentLen; i < target; i++) entitiesRef.current.push(new LiquidBlob(w, h, i));
      } else if (currentLen > target) {
        entitiesRef.current.splice(target);
      }
    } else if (bgType === 'waves') {
      if (currentLen === 0) {
        for (let i = 0; i < 5; i++) {
          entitiesRef.current.push(new Wave(
            h * 0.4 + (i * 50), 80 + (i * 20), 0.002 + (i * 0.001), 0.01 + (i * 0.005), 0.15 + (i * 0.05)
          ));
        }
      }
    } else if (bgType === 'stardust') {
      const target = config.density;
      if (currentLen < target) {
        for (let i = currentLen; i < target; i++) entitiesRef.current.push(new Star(w, h));
      } else if (currentLen > target) {
        entitiesRef.current.splice(target);
      }
    }
  }, [bgType, settings]);

  // Handle background type change (full reset of entities)
  useEffect(() => {
    entitiesRef.current = [];
    syncEntities(window.innerWidth, window.innerHeight);
  }, [bgType]); // Removed syncEntities to prevent endless loop. Re-triggers only on bgType swap

  // Sync counts dynamically (for sliders)
  useEffect(() => {
    syncEntities(window.innerWidth, window.innerHeight);
  }, [settings.liquid.count, settings.stardust.density, syncEntities]);

  // --- Canvas Render Loop ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener('resize', resize);
    resize();

    const renderLoop = () => {
      const config = settings[bgType];
      const rgb1 = hexToRgb(config.color1);

      if (bgType === 'liquid') {
        const rgb2 = hexToRgb(config.color2);
        ctx.fillStyle = '#0a0a0f';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'screen';
        entitiesRef.current.forEach(entity => {
          entity.update(width, height, mouseRef.current, cursorReact, config.speed);
          entity.draw(ctx, rgb1, rgb2, config.size);
        });
      } 
      else if (bgType === 'waves') {
        ctx.fillStyle = '#050510';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
        entitiesRef.current.forEach(entity => {
          entity.update(config.speed);
          entity.draw(ctx, width, height, rgb1, mouseRef.current, cursorReact, config.amplitude);
        });
      } 
      else if (bgType === 'stardust') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'lighter';
        entitiesRef.current.forEach(entity => {
          entity.update(width, height, mouseRef.current, cursorReact, config.speed);
          entity.draw(ctx, rgb1);
        });
      }

      ctx.globalCompositeOperation = 'source-over';
      animationFrameRef.current = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [bgType, cursorReact, settings]);

  // --- UI Components ---
  const SettingSlider = ({ label, value, min, max, step, onChange }) => (
    <div className="mb-4">
      <div className="flex justify-between mb-1">
        <label className="text-xs uppercase tracking-wider text-gray-400 font-semibold">{label}</label>
        <span className="text-xs text-gray-300">{value}</span>
      </div>
      <input 
        type="range" min={min} max={max} step={step} value={value} onChange={onChange}
        className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
      />
    </div>
  );

  const ColorPicker = ({ label, value, onChange }) => (
    <div className="mb-4 flex items-center justify-between">
      <label className="text-xs uppercase tracking-wider text-gray-400 font-semibold">{label}</label>
      <div className="flex items-center gap-2">
        <span className="text-gray-300 font-mono text-xs uppercase">{value}</span>
        <input 
          type="color" value={value} onChange={onChange}
          className="w-8 h-8 rounded bg-transparent border-0 cursor-pointer p-0 appearance-none shadow-sm"
        />
      </div>
    </div>
  );

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black cursor-crosshair select-none">
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full pointer-events-none" />

      {/* Hideaway Menu Container */}
      <div 
        className={`absolute top-6 right-6 z-10 w-80 max-h-[85vh] overflow-y-auto bg-black/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl transition-all duration-700 ease-in-out custom-scrollbar ${
          menuVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <h2 className="text-xl font-semibold text-white mb-6 tracking-wide flex items-center justify-between sticky top-0 bg-black/20 pb-2 backdrop-blur-md rounded">
          Settings
          <div className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
          </div>
        </h2>
        
        {/* Global Settings */}
        <div className="mb-6 pb-6 border-b border-white/10">
          <label className="block text-xs uppercase tracking-wider text-gray-400 mb-2 font-semibold">Background Theme</label>
          <select 
            value={bgType} onChange={(e) => setBgType(e.target.value)}
            className="w-full bg-white/10 border border-white/10 text-white text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer mb-4"
          >
            <option value="liquid" className="bg-gray-900 text-white">Liquid Metal Globs</option>
            <option value="waves" className="bg-gray-900 text-white">Neon Waves</option>
            <option value="stardust" className="bg-gray-900 text-white">Stardust Particles</option>
          </select>

          <div className="flex items-center justify-between mb-4">
            <span className="block text-sm text-white font-medium">Cursor Interaction</span>
            <button 
              onClick={() => setCursorReact(!cursorReact)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${cursorReact ? 'bg-blue-500' : 'bg-gray-600'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${cursorReact ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <span className="block text-sm text-white font-medium">Keep Screen On</span>
            </div>
            <button 
              onClick={toggleWakeLock} disabled={!wakeLockSupported}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${!wakeLockSupported ? 'bg-gray-700 opacity-50' : wakeLockEnabled ? 'bg-blue-500' : 'bg-gray-600'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${wakeLockEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>

        {/* Theme-Specific Settings */}
        <div className="pt-2">
          <h3 className="text-sm font-semibold text-white mb-4 tracking-wide opacity-80 flex items-center gap-2">
            <span className="w-1 h-4 bg-blue-500 rounded-full"></span>
            Theme Customization
          </h3>

          {bgType === 'liquid' && (
            <>
              <ColorPicker label="Primary Color" value={settings.liquid.color1} onChange={(e) => updateSetting('liquid', 'color1', e.target.value)} />
              <ColorPicker label="Secondary Color" value={settings.liquid.color2} onChange={(e) => updateSetting('liquid', 'color2', e.target.value)} />
              <SettingSlider label="Animation Speed" min="0.1" max="3" step="0.1" value={settings.liquid.speed} onChange={(e) => updateSetting('liquid', 'speed', parseFloat(e.target.value))} />
              <SettingSlider label="Blob Size" min="0.5" max="2" step="0.1" value={settings.liquid.size} onChange={(e) => updateSetting('liquid', 'size', parseFloat(e.target.value))} />
              <SettingSlider label="Blob Count" min="3" max="30" step="1" value={settings.liquid.count} onChange={(e) => updateSetting('liquid', 'count', parseInt(e.target.value))} />
            </>
          )}

          {bgType === 'waves' && (
            <>
              <ColorPicker label="Wave Color" value={settings.waves.color1} onChange={(e) => updateSetting('waves', 'color1', e.target.value)} />
              <SettingSlider label="Wave Speed" min="0.1" max="5" step="0.1" value={settings.waves.speed} onChange={(e) => updateSetting('waves', 'speed', parseFloat(e.target.value))} />
              <SettingSlider label="Amplitude (Height)" min="0.1" max="3" step="0.1" value={settings.waves.amplitude} onChange={(e) => updateSetting('waves', 'amplitude', parseFloat(e.target.value))} />
            </>
          )}

          {bgType === 'stardust' && (
            <>
              <ColorPicker label="Particle Color" value={settings.stardust.color1} onChange={(e) => updateSetting('stardust', 'color1', e.target.value)} />
              <SettingSlider label="Travel Speed" min="0.1" max="5" step="0.1" value={settings.stardust.speed} onChange={(e) => updateSetting('stardust', 'speed', parseFloat(e.target.value))} />
              <SettingSlider label="Particle Count" min="50" max="500" step="10" value={settings.stardust.density} onChange={(e) => updateSetting('stardust', 'density', parseInt(e.target.value))} />
            </>
          )}
        </div>
      </div>

      <div className={`absolute bottom-6 left-1/2 -translate-x-1/2 text-white/30 text-xs tracking-widest uppercase transition-opacity duration-1000 ${menuVisible ? 'opacity-0' : 'opacity-100'}`}>
        Move mouse to interact & show menu
      </div>

      <div className={`absolute top-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-white text-black text-sm font-medium shadow-lg transition-all duration-300 ${toastMessage ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'}`}>
        {toastMessage}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 4px; }
      `}} />
    </div>
  );
}