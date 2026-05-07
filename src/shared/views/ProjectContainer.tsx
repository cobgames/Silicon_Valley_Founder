import React, { Suspense } from 'react';
import { getProjectById } from '@core/registry';

interface ProjectContainerProps {
  projectId: string;
  onExit: () => void;
}

export const ProjectContainer: React.FC<ProjectContainerProps> = ({ projectId, onExit }) => {
  const project = getProjectById(projectId);

  if (!project) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-10 text-center">
        <div className="text-4xl mb-4">⚠️</div>
        <h3 className="font-black text-[#5D4037]">PROJECT NOT FOUND</h3>
        <button onClick={onExit} className="mt-4 underline text-sm">
          Return to Sanctuary
        </button>
      </div>
    );
  }

  const Entry = project.entryComponent;

  return (
    <div
      className="project-runtime relative w-full bg-black"
      style={{ height: '100%', minHeight: '100%' }}
    >
      <Suspense
        fallback={
          <div className="h-full w-full flex items-center justify-center bg-[#FDF6E3]">
            Loading...
          </div>
        }
      >
        <Entry
          onExit={(finalData: any) => {
            if (project.onProjectExit) project.onProjectExit(finalData);
            onExit();
          }}
        />
      </Suspense>
    </div>
  );
};
