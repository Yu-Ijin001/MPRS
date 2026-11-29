import React from 'react';

export function ToastContainer({ toasts }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div id="toast-container" className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <div className="toast-icon">{t.icon || '✅'}</div>
          <div>{t.message}</div>
        </div>
      ))}
    </div>
  );
}

window.ToastContainer = ToastContainer;
