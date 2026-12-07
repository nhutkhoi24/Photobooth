import React from 'react';
import { Check } from 'lucide-react';
import { usePhotobooth } from '../context/PhotoboothContext';
import { TRANSLATIONS } from '../data/i18n';
import type { PageRoute } from '../types/photobooth';

const FLOW_STEPS: Array<{ route: PageRoute; key: keyof typeof TRANSLATIONS.en.steps }> = [
  { route: 'templates', key: 'templates' },
  { route: 'camera', key: 'camera' },
  { route: 'editor', key: 'editor' },
  { route: 'export', key: 'export' },
];

export const WorkflowStepper: React.FC = () => {
  const { route, navigate, language } = usePhotobooth();
  const t = TRANSLATIONS[language];
  const currentIdx = FLOW_STEPS.findIndex((s) => s.route === route);

  if (currentIdx === -1) return null;

  return (
    <div className="border-b border-[#E5E9F2] bg-white">
      <div className="mx-auto max-w-5xl px-4 py-2.5">
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          {FLOW_STEPS.map((step, idx) => {
            const done = idx < currentIdx;
            const active = idx === currentIdx;
            return (
              <React.Fragment key={step.route}>
                <button
                  type="button"
                  onClick={() => navigate(step.route)}
                  className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#1A3C8F] text-white'
                      : done
                        ? 'text-[#1A3C8F] hover:bg-[#F3F5FA]'
                        : 'text-[#646B78] hover:text-[#181A1F]'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold ${
                      active
                        ? 'bg-white text-[#1A3C8F]'
                        : done
                          ? 'bg-[#CBEAD9] text-[#181A1F]'
                          : 'bg-[#F3F4F6] text-[#646B78]'
                    }`}
                  >
                    {done ? <Check className="h-2.5 w-2.5" /> : idx + 1}
                  </span>
                  <span>{t.steps[step.key]}</span>
                </button>
                {idx < FLOW_STEPS.length - 1 && (
                  <div
                    className={`hidden sm:block h-px flex-1 min-w-6 ${
                      idx < currentIdx ? 'bg-[#1A3C8F]/40' : 'bg-[#E5E9F2]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
