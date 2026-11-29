import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.jsx';

const rootElement = document.getElementById('root');
if (rootElement) {
  const createRoot = ReactDOM.createRoot || window.ReactDOM?.createRoot;
  const root = createRoot(rootElement);
  root.render(<App />);
}
