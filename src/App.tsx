import React from 'react';
import { PhotoboothProvider, usePhotobooth } from './context/PhotoboothContext';
import { CameraStudioPage } from './pages/CameraStudioPage';
import { CustomizationEditorPage } from './pages/CustomizationEditorPage';
import { ExportResultPage } from './pages/ExportResultPage';
import { TemplatesPage } from './pages/TemplatesPage';

const AppShell: React.FC = () => {
  const { route } = usePhotobooth();

  return (
    <main className="relative min-h-screen text-[#181A1F] bg-[linear-gradient(135deg,#EEF4FF_0%,#DCE8FD_48%,#EAF1FF_100%)] overflow-x-hidden">
      {/* Soft pastel organic corner shapes matching studio backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 -left-20 h-72 w-72 rounded-full bg-[#C7DCFD]/55" />
        <div className="absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-[#C4DAFC]/60" />
        <div className="absolute -top-20 -right-16 h-64 w-64 rounded-full bg-[#C7DCFD]/55" />
        <div className="absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-[#D0E2FE]/50" />
      </div>

      <div key={route} className="relative z-10 animate-page-enter">
        {route === 'templates' && <TemplatesPage />}
        {route === 'camera' && <CameraStudioPage />}
        {route === 'editor' && <CustomizationEditorPage />}
        {route === 'export' && <ExportResultPage />}
      </div>
    </main>
  );
};

export function App() {
  return (
    <PhotoboothProvider>
      <AppShell />
    </PhotoboothProvider>
  );
}

export default App;
