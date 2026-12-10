import { useEffect, useRef } from "react";
import Modal from "../ui/Modal";
import { useAuth } from "../../context/AuthContext";
import { drawShareCard } from "../../utils/shareCard";

export default function ShareModal({ bet, open, onClose }) {
  const canvasRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    if (open && canvasRef.current) drawShareCard(canvasRef.current, bet, user ? "@" + user.username : null);
  }, [open, bet, user]);

  function download() {
    const link = document.createElement("a");
    link.download = "bolbet.png";
    link.href = canvasRef.current.toDataURL();
    link.click();
  }

  return (
    <Modal open={open} onClose={onClose} title="Share your call" hint="Screenshot ready." width={360} center>
      <canvas ref={canvasRef} className="share-canvas" width="600" height="700" />
      <div className="modal-buttons">
        <button className="btn-outline" onClick={onClose}>Close</button>
        <button className="btn" onClick={download}>Download</button>
      </div>
    </Modal>
  );
}
