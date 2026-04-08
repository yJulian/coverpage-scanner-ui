import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { X, Camera as CameraIcon, Image as ImageIcon, Loader2 } from 'lucide-react';
import CornerEditor from './CornerEditor';
import { detectDocumentCorners, applyPerspectiveTransform, isReady as isCvReady } from '../utils/cvUtils';
import { uploadScan, getWebSocketUrl } from '../utils/api';

const STATE = {
  CAMERA: 'CAMERA',
  EDIT_CORNERS: 'EDIT_CORNERS',
  RESULT: 'RESULT'
};

export default function ScannerPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const videoRef = useRef(null);
  const wsRef = useRef(null);
  
  const roomCode = location.state?.roomCode;
  
  const [currentState, setCurrentState] = useState(STATE.CAMERA);
  const [snapshotUrl, setSnapshotUrl] = useState(null);
  const [detectedPoints, setDetectedPoints] = useState(null);
  const [resultUrl, setResultUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (roomCode && !wsRef.current) {
      const ws = new WebSocket(getWebSocketUrl(roomCode));
      ws.onopen = () => console.log('Joined room:', roomCode);
      ws.onmessage = (e) => console.log('WS msg:', e.data);
      ws.onclose = () => console.log('WS closed');
      wsRef.current = ws;
    }
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [roomCode]);

  // Stop camera when unmounting or changing state from CAMERA
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
  };

  useEffect(() => {
    if (currentState === STATE.CAMERA) {
      startCamera();
    } else {
      stopCamera();
    }
    return stopCamera;
  }, [currentState]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Camera access denied or unavilable:", err);
      // Fallback message could be set here
    }
  };

  const handleCapture = () => {
    if (!videoRef.current) return;
    setIsProcessing(true);
    
    const video = videoRef.current;
    
    const displayWidth = video.offsetWidth || video.videoWidth;
    const displayHeight = video.offsetHeight || video.videoHeight;
    
    const canvas = document.createElement('canvas');
    canvas.width = displayWidth;
    canvas.height = displayHeight;
    
    const ctx = canvas.getContext('2d');
    
    const videoRatio = video.videoWidth / video.videoHeight;
    const canvasRatio = canvas.width / canvas.height;
    
    let drawCols = video.videoWidth;
    let drawRows = video.videoHeight;
    let offsetX = 0;
    let offsetY = 0;

    if (videoRatio > canvasRatio) {
      drawCols = video.videoHeight * canvasRatio;
      offsetX = (video.videoWidth - drawCols) / 2;
    } else {
      drawRows = video.videoWidth / canvasRatio;
      offsetY = (video.videoHeight - drawRows) / 2;
    }
    
    ctx.drawImage(video, offsetX, offsetY, drawCols, drawRows, 0, 0, canvas.width, canvas.height);
    
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setSnapshotUrl(dataUrl);

    // Wait a brief moment to ensure UI updates to processing state, then detect
    setTimeout(() => {
      const img = new Image();
      img.src = dataUrl;
      img.onload = () => {
        // Run Edge Detection
        let points = null;
        if (isCvReady()) {
          try {
            points = detectDocumentCorners(img, canvas.width, canvas.height);
          } catch(e) {
            console.error("CV Detection error: ", e);
          }
        }
        
        // Fallback bounds if OpenCV is not loaded or failed
        if (!points) {
           const w = canvas.width;
           const h = canvas.height;
           points = [
             { x: w * 0.1, y: h * 0.1 },
             { x: w * 0.9, y: h * 0.1 },
             { x: w * 0.9, y: h * 0.9 },
             { x: w * 0.1, y: h * 0.9 }
           ];
        }
        
        setDetectedPoints(points);
        setIsProcessing(false);
        setCurrentState(STATE.EDIT_CORNERS);
      };
    }, 100);
  };

  const handleEditComplete = (finalPoints) => {
    setIsProcessing(true);
    
    // Kleines Timeout, damit der Loading-Spinner angezeigt wird
    setTimeout(() => {
      const img = new Image();
      img.src = snapshotUrl;
      img.onload = () => {
        try {
          const result = applyPerspectiveTransform(img, finalPoints, img.width, img.height);
          if (result) {
            setResultUrl(result);
            setCurrentState(STATE.RESULT);
          } else {
            console.error("Warp failed - CV maybe not ready.");
            alert("Fehler bei der Entzerrung. Lade Seite neu, falls OpenCV noch lädt.");
          }
        } catch(e) {
          console.error("Transform error: ", e);
        } finally {
          setIsProcessing(false);
        }
      };
    }, 100);
  };

  const handleRetake = () => {
    setSnapshotUrl(null);
    setDetectedPoints(null);
    setResultUrl(null);
    setCurrentState(STATE.CAMERA);
  };

  const renderCameraState = () => (
    <>
      <div className="scanner-frame-container" style={{ margin: '-1.5rem', flex: 1, backgroundColor: '#000' }}>
        <video 
          ref={videoRef} 
          playsInline
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <div className="scanner-overlay animate-in delay-1">
          <div className="scanner-overlay-inner"></div>
        </div>
      </div>
      
      <div className="scanner-controls">
        <button className="btn-glass" style={{ width: '50px', height: '50px', borderRadius: '50%', padding: '0', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={handleRetake}>
          <ImageIcon size={20} />
        </button>
        
        <button className="capture-btn" onClick={handleCapture} disabled={isProcessing}>
          <div className="capture-btn-inner" style={{ backgroundColor: isProcessing ? '#ccc' : 'white' }}>
             {isProcessing && <Loader2 className="animate-spin" size={24} style={{ color: '#000', margin: 'auto', marginTop: '24px' }} />}
          </div>
        </button>

        <div style={{ width: '50px', height: '50px' }}></div>
      </div>
    </>
  );

  const renderEditState = () => (
    <div style={{ position: 'absolute', inset: 0, zIndex: 30, background: '#000' }}>
      <CornerEditor 
        imageUrl={snapshotUrl} 
        initialPoints={detectedPoints} 
        onComplete={handleEditComplete} 
        onCancel={handleRetake} 
      />
    </div>
  );

  const handleUploadScan = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch(resultUrl);
      const blob = await response.blob();
      const result = await uploadScan(blob);
      
      let msg = "Erfolgreich gespeichert!\n\n";
      if (result.status === 'success') {
        msg += `Name: ${result.data.first_name} ${result.data.last_name}\nMatrikelnummer: ${result.data.matriculation_number}`;
      } else if (result.status === 'partial') {
        const info = result.data.info || {};
        msg += `Info:\nVorname: ${info.first_name || '-'}\nNachname: ${info.last_name || '-'}\nMatrikelnummer: ${info.matriculation_number || '-'}\n\nFehlend: ${result.data.missing ? result.data.missing.join(', ') : ''}`;
      } else {
        msg += "Dokument verarbeitet, aber Format unbekannt.";
      }
      alert(msg);
      navigate('/');
    } catch (e) {
      console.error(e);
      alert("Fehler beim Hochladen des Scans.");
    } finally {
      setIsProcessing(false);
    }
  };

  const renderResultState = () => (
    <div className="animate-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', margin: '-1.5rem', background: '#000' }}>
      <div style={{ flex: 1, padding: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img 
          src={resultUrl} 
          alt="Scanned Document" 
          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }} 
        />
      </div>
      <div style={{ padding: '1.5rem', background: 'rgba(0,0,0,0.8)', display: 'flex', gap: '1rem' }}>
        <button className="btn btn-glass" onClick={handleRetake} disabled={isProcessing} style={{ flex: 1 }}>Wiederholen</button>
        <button className="btn btn-primary" onClick={handleUploadScan} disabled={isProcessing} style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isProcessing ? <Loader2 size={24} className="animate-spin" /> : 'Fertig Speichern'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="scanner-view" style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {currentState === STATE.CAMERA && (
        <div className="scanner-header">
          <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '0.5rem' }}>
            <X size={24} />
          </button>
          <span style={{ margin: '0 auto', fontWeight: '500' }}>Dokument scannen</span>
          <div style={{ width: '40px' }}></div>
        </div>
      )}

      {currentState === STATE.CAMERA && renderCameraState()}
      {currentState === STATE.EDIT_CORNERS && renderEditState()}
      {currentState === STATE.RESULT && renderResultState()}
      
      {isProcessing && currentState !== STATE.CAMERA && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
          <Loader2 className="animate-spin" size={48} color="white" />
          <p>Bildverarbeitung...</p>
        </div>
      )}
    </div>
  );
}
