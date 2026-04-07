import React, { useState, useRef, useEffect } from 'react';

export default function CornerEditor({ imageUrl, initialPoints, onComplete, onCancel }) {
  const containerRef = useRef(null);
  const [points, setPoints] = useState(initialPoints);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [activePoint, setActivePoint] = useState(null);

  useEffect(() => {
    // Wenn neues Image kommt, warte bis geladen und setze Punkte auf Bildgröße skaliert
    const img = new Image();
    img.src = imageUrl;
    img.onload = () => {
      // In unserem Fall ist das Canvas/Video Snapshot bereits auf die Containergröße skaliert.
      // Wir müssen nur die Punkte, die auf die Snapshot-Auflösung bezogen sind, anzeigen.
      // Falls Snapshot-Größe = Container-Größe ist, brauchen wir hier nichts skalieren.
      setImageSize({ width: img.width, height: img.height });
      setPoints(initialPoints);
    };
  }, [imageUrl, initialPoints]);

  const handlePointerDown = (index, e) => {
    setActivePoint(index);
    e.target.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (activePoint === null || !containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    // Berechne Touch/Maus Position relativ zum Container
    let x = e.clientX - rect.left;
    let y = e.clientY - rect.top;
    
    // Begrenze auf Container Bounds
    x = Math.max(0, Math.min(x, rect.width));
    y = Math.max(0, Math.min(y, rect.height));

    setPoints(prev => {
      const newPoints = [...prev];
      newPoints[activePoint] = { x, y };
      return newPoints;
    });
  };

  const handlePointerUp = (e) => {
    if (activePoint !== null) {
      e.target.releasePointerCapture(e.pointerId);
      setActivePoint(null);
    }
  };

  if (!points || points.length !== 4) return null;

  // Der SVG Pfad für das Highlight (alles außerhalb wird mit grauem Hintergrund überdeckt)
  const pathData = `M 0,0 L ${imageSize.width},0 L ${imageSize.width},${imageSize.height} L 0,${imageSize.height} Z ` +
                   `M ${points[0].x},${points[0].y} ` +
                   `L ${points[1].x},${points[1].y} ` +
                   `L ${points[2].x},${points[2].y} ` +
                   `L ${points[3].x},${points[3].y} Z`;

  return (
    <div 
      className="corner-editor-container"
      ref={containerRef}
      style={{
        position: 'relative',
        width: imageSize.width || '100%',
        height: imageSize.height || '100%',
        maxWidth: '100%',
        overflow: 'hidden',
        userSelect: 'none',
        touchAction: 'none'
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Das Snapshot Bild */}
      <img 
        src={imageUrl} 
        alt="Snapshot" 
        style={{ width: '100%', height: '100%', pointerEvents: 'none', objectFit: 'contain' }} 
      />

      {/* SVG Overlay für Maske und Kanten */}
      <svg 
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <path 
          d={pathData} 
          fillRule="evenodd" 
          fill="rgba(0,0,0,0.6)" 
        />
        <polygon 
          points={points.map(p => `${p.x},${p.y}`).join(' ')} 
          fill="none" 
          stroke="var(--primary)" 
          strokeWidth="3" 
        />
      </svg>

      {/* Draggable Corner Nodes */}
      {points.map((p, index) => (
        <div
          key={index}
          onPointerDown={(e) => handlePointerDown(index, e)}
          style={{
            position: 'absolute',
            left: p.x,
            top: p.y,
            width: '40px',
            height: '40px',
            transform: 'translate(-50%, -50%)',
            cursor: 'grab',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'auto',
            touchAction: 'none'
          }}
        >
          <div style={{
            width: '16px',
            height: '16px',
            backgroundColor: 'var(--primary)',
            border: '2px solid white',
            borderRadius: '50%',
            boxShadow: '0 0 10px rgba(0,0,0,0.5)',
            transform: activePoint === index ? 'scale(1.5)' : 'scale(1)',
            transition: 'transform 0.1s'
          }} />
        </div>
      ))}
      
      {/* Controls Overlay am Boden */}
      <div style={{ position: 'absolute', bottom: '2rem', left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: '1rem', padding: '0 1.5rem', pointerEvents: 'auto' }}>
        <button className="btn btn-glass" onClick={onCancel} style={{ flex: 1 }}>Zurück</button>
        <button className="btn btn-primary" onClick={() => onComplete(points, imageSize.width, imageSize.height)} style={{ flex: 2 }}>Weiter (Entzerren)</button>
      </div>
    </div>
  );
}
