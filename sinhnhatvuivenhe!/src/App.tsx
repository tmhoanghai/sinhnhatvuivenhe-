/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';

// Math helpers for particle heart
interface Particle {
  baseX: number;
  baseY: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spring: number;
  friction: number;
  size: number;
  color: string;
  screenX: number;
  screenY: number;
  perspective: number;
  zDepth: number;
}

interface Spark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

const PHRASES = [
  "i love you",
  "anh yêu em nhiều lắm",
  "mỗi ngày một chút xíu",
  "my everything",
  "trái tim này là của em",
  "mãi bên nhau nhé",
  "everything I need"
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Particle[] = [];
    let sparks: Spark[] = [];
    
    // Config
    const numParticles = 10000; // Reduced for less lag, visual density maintained with size
    const numSparks = 150;
    let angleY = -Math.PI / 4; // Start at a nice angle
    let isInteracting = false;
    
    // Resize handler
    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      } else {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', resize);
    resize();

    const handlePointerDown = () => { isInteracting = true; };
    const handlePointerUp = () => { isInteracting = false; };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    // Initialize 3D Math Heart Particles
    let i = 0;
    while (i < numParticles) {
      // Use bounding box of [-2, 2] which fits the heart
      let px = (Math.random() - 0.5) * 4; 
      let py = (Math.random() - 0.5) * 4;
      let pz = (Math.random() - 0.5) * 4;
      
      let x2 = px * px;
      let y2 = py * py;
      let z2 = pz * pz;
      
      // Full 3D Heart Equation: (x^2 + 9/4 y^2 + z^2 - 1)^3 - x^2 z^3 - 9/80 y^2 z^3 <= 0
      let a = x2 + 2.25 * y2 + z2 - 1.0;
      let val = a * a * a - x2 * z2 * pz - 0.1125 * y2 * z2 * pz;
      
      if (val <= 0.0 && val > -0.1) { // Only surface particles for a clearer shell
            const scaleFactor = 16;
            const baseX = px * scaleFactor;
            const baseY = -pz * scaleFactor; // canvas y is down, math z is up
            // Swap Z and Y for rendering so it faces forward correctly
            const baseZ = py * scaleFactor;
            
            // Pure romantic red color palette
            let color;
            const rand = Math.random();
            if (rand < 0.2) color = `rgba(255, 60, 80, 1)`; // Light bright red
            else if (rand < 0.5) color = `rgba(255, 20, 40, 1)`; // Pure red
            else if (rand < 0.8) color = `rgba(200, 0, 20, 1)`; // Deep red
            else color = `rgba(150, 0, 10, 1)`; // Dark red

            particles.push({
              baseX, baseY, baseZ,
              x: baseX, y: baseY, z: baseZ,
              vx: 0, vy: 0, vz: 0,
              spring: 0.05 + Math.random() * 0.05, // Faster spring
              friction: 0.8 + Math.random() * 0.05,
              size: Math.random() * 1.5 + 0.5,
              color,
              screenX: 0,
              screenY: 0,
              perspective: 1,
              zDepth: 0
            });
            i++;
      }
    }

    // Initialize Sparks
    const createSpark = (): Spark => ({
      x: (Math.random() - 0.5) * 40,
      y: (Math.random() - 0.5) * 40,
      z: (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 0.2,
      vy: Math.random() * -0.5 - 0.1, // Float upward
      vz: (Math.random() - 0.5) * 0.2,
      size: Math.random() * 2 + 0.5,
      color: `rgba(255, ${Math.floor(200 + Math.random() * 55)}, ${Math.floor(Math.random() * 100)}, 1)`, // Golden sparks
      life: 0,
      maxLife: 100 + Math.random() * 100,
    });

    for (let j = 0; j < numSparks; j++) {
      const s = createSpark();
      s.life = Math.random() * s.maxLife; // pre-age
      sparks.push(s);
    }

    // A beautiful downward tilt (looking from ABOVE, heart top facing camera)
    const tiltX = 0.35; 
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);

    const animate = () => {
      ctx.globalCompositeOperation = 'source-over';
      
      ctx.fillStyle = '#050002'; 
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2 - 15; // Center the top-heavy view

      // Radial Gradient Behind Heart for Magic Glow
      const gradient = ctx.createRadialGradient(
        centerX, centerY, 0,
        centerX, centerY, Math.min(canvas.width, canvas.height) * 0.6
      );
      gradient.addColorStop(0, 'rgba(120, 10, 40, 0.1)'); // Reduced opacity to prevent blowout
      gradient.addColorStop(0.5, 'rgba(50, 0, 15, 0.02)');
      gradient.addColorStop(1, 'rgba(5, 0, 2, 0)');
      
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
      
      // Base scale depending on screen size (made heart larger again)
      const scaleBase = Math.min(canvas.width, canvas.height) / 38;
      const scale = scaleBase;
      
      angleY += 0.04; // Smooth, reasonable rotation

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const focalLength = 300;
      const zOffset = 60; // Pull back into the screen

      // Update physics and project
      particles.forEach(p => {
        // Spring back to base shape softly
        p.vx += (p.baseX - p.x) * p.spring;
        p.vy += (p.baseY - p.y) * p.spring;
        p.vz += (p.baseZ - p.z) * p.spring;
        
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.vz *= p.friction;
        
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        // Rotate around Y axis
        const rotX_Y = p.x * cosY - p.z * sinY;
        const rotZ_Y = p.x * sinY + p.z * cosY;
        const rotY_Y = p.y; // Stopped up and down bobbing

        // Tilt forward (rotate around X axis)
        const rotY = rotY_Y * cosX - rotZ_Y * sinX;
        const rotZ = rotY_Y * sinX + rotZ_Y * cosX;
        const rotX = rotX_Y;
        
        // 3D Perspective Projection
        p.perspective = focalLength / (focalLength + rotZ + zOffset);
        p.screenX = centerX + rotX * scale * p.perspective;
        p.screenY = centerY + rotY * scale * p.perspective;
        p.zDepth = rotZ;
      });
      
      // Top Ring (English)
      const EN_RIBBON = " I LOVE YOU ♥ MY EVERYTHING ♥ FOREVER ♥ ONLY YOU ♥ ";
      // Middle Ring (Vietnamese)
      const VN_RIBBON = " ANH YÊU EM NHIỀU LẮM ♥ TRÁI TIM NÀY LÀ CỦA EM ♥ MÃI BÊN NHAU ♥ ";
      // Bottom Ring (Birthday)
      const BDAY_RIBBON = " CHÚC MỪNG SINH NHẬT EM YÊU ♥ HAPPY BIRTHDAY ♥ ";
      
      const textRingRadius = 14.5; // Tightly hugged radius around the bottom tip
      const textRingYTop = 13.0; 
      const textRingYMid = 15.5; 
      const textRingYBottom = 18.0; 
      const textNodes: any[] = [];
      const sparkNodes: any[] = [];
      
      // Update physics and project sparks
      sparks.forEach(s => {
        s.x += s.vx;
        s.y += s.vy;
        s.z += s.vz;
        s.life++;
        if (s.life > s.maxLife) {
            Object.assign(s, createSpark());
            s.life = 0;
            // Target the spawn near the bottom of the heart
            s.x = (Math.random() - 0.5) * 30;
            s.y = 10 + Math.random() * 15; // Bottom area
            s.z = (Math.random() - 0.5) * 30;
        }

        const rotX_Y = s.x * cosY - s.z * sinY;
        const rotZ_Y = s.x * sinY + s.z * cosY;
        const rotY_Y = s.y;

        const rotY = rotY_Y * cosX - rotZ_Y * sinX;
        const rotZ = rotY_Y * sinX + rotZ_Y * cosX;
        const rotX = rotX_Y;
        
        const perspective = focalLength / (focalLength + rotZ + zOffset);
        
        sparkNodes.push({
           isSpark: true,
           color: s.color,
           size: s.size,
           opacity: Math.max(0, 1 - (s.life / s.maxLife)),
           screenX: centerX + rotX * scale * perspective,
           screenY: centerY + rotY * scale * perspective,
           perspective,
           zDepth: rotZ
        });
      });
      
      // Add top ring
      for(let i=0; i<EN_RIBBON.length; i++) {
         const charRotY = angleY * 0.8 - (i * Math.PI * 2) / EN_RIBBON.length;
         const px = Math.sin(charRotY) * textRingRadius;
         const pz = Math.cos(charRotY) * textRingRadius;
         const py = textRingYTop;

         const rotY = py * cosX - pz * sinX;
         const rotZ = py * sinX + pz * cosX;
         const rotX = px;
         
         const perspective = focalLength / (focalLength + rotZ + zOffset);
         
         textNodes.push({
           isText: true,
           textType: 'en',
           char: EN_RIBBON[i],
           screenX: centerX + rotX * scale * perspective,
           screenY: centerY + rotY * scale * perspective,
           perspective,
           zDepth: rotZ
         });
      }

      // Add middle ring
      for(let i=0; i<VN_RIBBON.length; i++) {
         const charRotY = angleY * 0.8 - (i * Math.PI * 2) / VN_RIBBON.length; 
         const px = Math.sin(charRotY) * textRingRadius;
         const pz = Math.cos(charRotY) * textRingRadius;
         const py = textRingYMid;

         const rotY = py * cosX - pz * sinX;
         const rotZ = py * sinX + pz * cosX;
         const rotX = px;
         
         const perspective = focalLength / (focalLength + rotZ + zOffset);
         
         textNodes.push({
           isText: true,
           textType: 'vn',
           char: VN_RIBBON[i],
           screenX: centerX + rotX * scale * perspective,
           screenY: centerY + rotY * scale * perspective,
           perspective,
           zDepth: rotZ
         });
      }

      // Add bottom ring
      for(let i=0; i<BDAY_RIBBON.length; i++) {
         const charRotY = angleY * 0.8 - (i * Math.PI * 2) / BDAY_RIBBON.length; 
         const px = Math.sin(charRotY) * textRingRadius;
         const pz = Math.cos(charRotY) * textRingRadius;
         const py = textRingYBottom;

         const rotY = py * cosX - pz * sinX;
         const rotZ = py * sinX + pz * cosX;
         const rotX = px;
         
         const perspective = focalLength / (focalLength + rotZ + zOffset);
         
         textNodes.push({
           isText: true,
           textType: 'bday',
           char: BDAY_RIBBON[i],
           screenX: centerX + rotX * scale * perspective,
           screenY: centerY + rotY * scale * perspective,
           perspective,
           zDepth: rotZ
         });
      }
      
      // Combine and sort to draw further elements first
      const allRenderables = [...particles, ...textNodes, ...sparkNodes].sort((a: any, b: any) => b.zDepth - a.zDepth);
      
      // Using normal blending for more realistic/solid look instead of additive glow
      ctx.globalCompositeOperation = 'source-over'; 
      
      for (let j = 0; j < allRenderables.length; j++) {
        const item = allRenderables[j];
        
        if (item.isText) {
          // Dim characters in the back, bright in the front
          const isFront = item.zDepth < 0;
          const opacity = isFront ? Math.min(1, item.perspective) : Math.max(0.05, item.perspective * 0.2);
          
          let fillColor = isFront ? '#ffffff' : '#cc5577';
          let shadowCol = 'rgba(255, 150, 180, 0.9)';
          let fontSize = Math.max(8, 26 * item.perspective * scale / 22);

          if (item.textType === 'bday') {
             const time = Date.now() * 0.003;
             const pulse = Math.sin(time + item.screenX * 0.02) * 0.15 + 1.1;
             fontSize *= pulse;
             if (isFront) {
               fillColor = '#ffe6ea';
               shadowCol = 'rgba(255, 100, 150, 1)';
             }
          }

          ctx.globalAlpha = opacity;
          ctx.fillStyle = fillColor;
          if (isFront) {
            ctx.shadowColor = shadowCol;
            ctx.shadowBlur = 12;
          } else {
            ctx.shadowBlur = 0; // No glow in the back
          }
          
          // Thicker, bolder text
          ctx.font = `italic 900 ${fontSize}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.char, item.screenX, item.screenY);
        } else if (item.isSpark) {
          let drawSize = Math.max(0.5, item.size * item.perspective);
          ctx.shadowBlur = 10;
          ctx.shadowColor = item.color;
          ctx.globalAlpha = item.opacity * Math.min(1, item.perspective);
          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.arc(item.screenX, item.screenY, drawSize, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        } else {
          ctx.shadowBlur = 0; // Reset shadow for particles
          // Make particles much thicker and bolder using circles
          let drawSize = Math.max(1.0, item.size * item.perspective * 1.5);
          const opacity = Math.min(1, Math.max(0.6, item.perspective));
          
          ctx.globalAlpha = opacity;
          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.arc(item.screenX, item.screenY, drawSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0; // Final reset
      
      ctx.globalCompositeOperation = 'source-over'; // Reset blending
      ctx.globalAlpha = 1.0;
      
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="w-full h-screen bg-[#050002] text-[#fff0f5] font-serif flex flex-col overflow-hidden relative"> 
      
      {/* Canvas Layer */}
      <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
        <canvas 
          ref={canvasRef} 
          className="block touch-none w-full h-full pointer-events-auto"
        />
      </div>

      {/* Romantic Minimalistic Overlay */}
      <main className="absolute inset-0 z-20 flex flex-col items-center pointer-events-none pt-12 md:pt-16">
      </main>
    </div>
  );
}

