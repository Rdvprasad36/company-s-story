import { useEffect, useMemo, useRef, useState } from 'react';
import sampleData from './data/filings.json';
import { buildStoryFromObject, buildStoryFromText, type StoryResult } from './core';
import { EmptyState } from './components/EmptyState';
import { FileInput } from './components/FileInput';
import { IssueList } from './components/IssueList';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { ProfitChart } from './components/ProfitChart';
import { RevenueChart } from './components/RevenueChart';
import { Summary } from './components/Summary';
import { Timeline } from './components/Timeline';

export function App() {
  const sampleStory = useMemo(() => buildStoryFromObject(sampleData), []);
  const [story, setStory] = useState<StoryResult | null>(sampleStory);
  const [isCustomFile, setIsCustomFile] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState('Reading filings...');
  const [fileError, setFileError] = useState<string | null>(null);
  const [highlightedIssueId, setHighlightedIssueId] = useState<string | null>(null);
  const loadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (loadTimerRef.current !== null) window.clearTimeout(loadTimerRef.current);
    };
  }, []);

  const handleLoadText = (text: string) => {
    const result = buildStoryFromText(text);
    if (!result.ok) {
      setFileError(result.error);
      return;
    }
    setFileError(null);
    setProcessingLabel('Analysing uploaded filings...');
    setIsProcessing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (loadTimerRef.current !== null) window.clearTimeout(loadTimerRef.current);
    loadTimerRef.current = window.setTimeout(() => {
      setStory(result.story);
      setIsCustomFile(true);
      setHighlightedIssueId(null);
      setIsProcessing(false);
    }, 480);
  };

  const handleResetSample = () => {
    setFileError(null);
    setProcessingLabel('Restoring sample company...');
    setIsProcessing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (loadTimerRef.current !== null) window.clearTimeout(loadTimerRef.current);
    loadTimerRef.current = window.setTimeout(() => {
      setStory(sampleStory);
      setIsCustomFile(false);
      setHighlightedIssueId(null);
      setIsProcessing(false);
    }, 360);
  };

  const handleJumpToIssue = (issueId: string) => {
    setHighlightedIssueId(issueId);
    const el = document.getElementById(`issue-${issueId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
    } else {
      const section = document.getElementById('issues');
      section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpToAllIssues = () => {
    setHighlightedIssueId(null);
    const section = document.getElementById('issues');
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="page-shell">
      {story && (
        <nav className="top-nav" aria-label="Page sections">
          <div className="top-nav-inner">
            <a href="#summary" className="nav-brand">
              {story.company}
            </a>
            <div className="nav-links">
              <a href="#revenue">Sales</a>
              <a href="#profit">Profit</a>
              <a href="#timeline">Timeline</a>
              <a href="#issues">Issues ({story.issues.length})</a>
              <a href="#try-file" className="nav-cta">Try file</a>
            </div>
          </div>
        </nav>
      )}
      <main className="page-container">
        {isProcessing ? (
          <LoadingSkeleton variant="page" label={processingLabel} />
        ) : story ? (
          <>
            <Summary
              story={story}
              onJumpToIssue={handleJumpToIssue}
              onJumpToAllIssues={handleJumpToAllIssues}
            />
            <RevenueChart years={story.years} onJumpToIssue={handleJumpToIssue} />
            <ProfitChart years={story.years} onJumpToIssue={handleJumpToIssue} />
            <Timeline years={story.years} onJumpToIssue={handleJumpToIssue} />
            <IssueList issues={story.issues} highlightedIssueId={highlightedIssueId} />
          </>
        ) : (
          <EmptyState
            message={fileError ?? 'Load a valid company filing JSON file to inspect its story.'}
            onReset={handleResetSample}
          />
        )}

        <FileInput
          isCustomFile={isCustomFile}
          error={fileError}
          onLoadText={handleLoadText}
          onResetSample={handleResetSample}
        />

        <footer className="page-footer">
          <p>
            Processed entirely in your browser. Numbers are shown only as recorded in the loaded file, with every adjustment and gap flagged openly.
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;
