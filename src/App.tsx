import React from 'react';
import { PhotoboothProvider, usePhotobooth } from './context/PhotoboothContext';
import { CameraStudioPage } from './pages/CameraStudioPage';
import { CustomizationEditorPage } from './pages/CustomizationEditorPage';
import { ExportResultPage } from './pages/ExportResultPage';
import { TemplatesPage } from './pages/TemplatesPage';

const AppShell: React.FC = () => {
  const { route } = usePhotobooth();

  return (
    <main className="min-h-screen bg-[#D7E4F9] text-[#181A1F]">
      <div key={route} className="animate-page-enter">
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
