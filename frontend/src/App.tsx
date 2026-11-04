import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { Analytics } from './pages/Analytics';
import { Inventory } from './pages/Inventory';
import { Alerts } from './pages/Alerts';
import { Zones } from './pages/Zones';
import { Settings } from './pages/Settings';
import { LiveVision } from './pages/LiveVision';
import { MockPOS } from './pages/MockPOS';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="zones" element={<Zones />} />
          <Route path="live" element={<LiveVision />} />
          <Route path="pos" element={<MockPOS />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
