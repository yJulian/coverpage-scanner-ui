import { Link, useNavigate } from 'react-router-dom';
import { Plus, LogIn } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const handleCreateRoom = () => {
    // Später API Logik hier, um Raum zu erstellen.
    // Gehe für Mockup direkt in den Scanner.
    navigate('/scanner');
  };

  return (
    <div className="landing-hero animate-in">
      <h1 className="hero-title title-gradient delay-1">Dokumente<br/>Einfach Scannen</h1>
      <p className="hero-subtitle delay-2">Erstelle einen Raum oder trete einem existierenden bei, um deine Deckblätter zu scannen.</p>
      
      <div className="action-cards delay-3">
        <button onClick={handleCreateRoom} className="action-card glass-panel" style={{ border: 'none', cursor: 'pointer', textAlign: 'left', background: 'rgba(30, 41, 59, 0.4)' }}>
          <div className="card-icon-wrapper">
            <Plus size={24} />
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
