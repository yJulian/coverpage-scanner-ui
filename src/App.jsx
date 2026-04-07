import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Camera } from 'lucide-react';
import './App.css';

import LandingPage from './pages/LandingPage';
import JoinRoom from './pages/JoinRoom';
import ScannerPage from './pages/ScannerPage';

function App() {
  return (
    <BrowserRouter>
      <div className="app-wrapper">
        <nav className="top-nav glass-panel animate-in" style={{ borderRadius: '0 0 20px 20px', borderTop: 'none', margin: '0 0.5rem' }}>
          <Link to="/" className="logo-text">
            <div className="logo-icon">
              <Camera size={24} />
            </div>
            Deckblatt Scanner
          </Link>
        </nav>
        
        <main className="page-container">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/join" element={<JoinRoom />} />
            <Route path="/scanner" element={<ScannerPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
