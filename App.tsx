
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Home } from './pages/Home';
import { Scanner } from './pages/Scanner';
import { Guide } from './pages/Guide';
import { Detail } from './pages/Detail';
import { Settings } from './pages/Settings';
import { Journal } from './pages/Journal';

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/scanner" element={<Scanner />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/detail/:id" element={<Detail />} />
        <Route path="/settings/:id" element={<Settings />} />
        <Route path="/journal/:id" element={<Journal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
