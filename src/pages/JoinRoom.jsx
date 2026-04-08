import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function JoinRoom() {
  const navigate = useNavigate();
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const inputRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  const handleChange = (index, value) => {
    if (value.length > 1) value = value[0];
    if (!/^[a-zA-Z0-9]*$/.test(value)) return;
    
    const newPin = [...pin];
    newPin[index] = value.toUpperCase();
    setPin(newPin);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs[index + 1].current.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      inputRefs[index - 1].current.focus();
    } else if (e.key === 'Enter' && pin.every(p => p !== '')) {
      handleJoin();
    }
  };

  const handleJoin = () => {
    if (pin.every(p => p !== '')) {
      const roomCode = pin.join('');
      navigate('/scanner', { state: { roomCode, isOwner: false } });
    }
  };

  const isFormValid = pin.every(p => p !== '');

  return (
    <div className="pin-view animate-in">
      <div className="pin-header delay-1">
        <h2 className="title-gradient">Raum Code</h2>
        <p>Bitte gib den 6-stelligen Code ein, der auf dem anderen Gerät angezeigt wird.</p>
      </div>

      <div className="pin-inputs delay-2">
        {pin.map((digit, index) => (
          <input
            key={index}
            ref={inputRefs[index]}
            type="text"
            inputMode="text"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className={`pin-digit ${digit ? 'filled' : ''}`}
            autoFocus={index === 0}
          />
        ))}
      </div>

      <div className="delay-3" style={{ width: '100%', maxWidth: '300px', marginTop: '2rem' }}>
        <button 
          className="btn btn-primary" 
          disabled={!isFormValid}
          onClick={handleJoin}
        >
          Beitreten <ArrowRight size={20} />
        </button>
        <button 
          className="btn btn-glass" 
          style={{ marginTop: '1rem' }}
          onClick={() => navigate(-1)}
        >
          Zurück
        </button>
      </div>
    </div>
  );
}
