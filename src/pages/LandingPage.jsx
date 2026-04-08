import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Plus, LogIn, Loader2 } from 'lucide-react';
import { createRoom } from '../utils/api';

export default function LandingPage() {
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateRoom = async () => {
    try {
      setIsCreating(true);
      const roomData = await createRoom('Host User');
      // Pass room context to scanner
      navigate('/scanner', { state: { roomCode: roomData.code, isOwner: true } });
    } catch (err) {
      console.error("Room creation failed", err);
      alert("Fehler beim Erstellen des Raumes. Ist das Backend an?");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="landing-hero animate-in">
      <h1 className="hero-title title-gradient delay-1">Dokumente<br/>Einfach Scannen</h1>
      <p className="hero-subtitle delay-2">Erstelle einen Raum oder trete einem existierenden bei, um deine Deckblätter zu scannen.</p>
      
      <div className="action-cards delay-3">
        <button onClick={handleCreateRoom} disabled={isCreating} className="action-card glass-panel" style={{ border: 'none', cursor: 'pointer', textAlign: 'left', background: 'rgba(30, 41, 59, 0.4)' }}>
          <div className="card-icon-wrapper">
            {isCreating ? <Loader2 size={24} className="animate-spin" /> : <Plus size={24} />}
          </div>
          <div>
            <h3 className="card-title">Neuen Raum erstellen</h3>
            <p className="card-desc">Startet eine neue Upload-Sitzung</p>
          </div>
        </button>

        <Link to="/join" className="action-card glass-panel">
          <div className="card-icon-wrapper purple">
            <LogIn size={24} />
          </div>
          <div>
            <h3 className="card-title">Raum beitreten</h3>
            <p className="card-desc">Mittels PIN-Code zum Scanner verbinden</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
