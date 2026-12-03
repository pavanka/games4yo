import { UnifiedPuzzleCard, getSuggestedTimeLimit } from '@aira/puzzle-engine';

export default function PuzzleModal({ puzzle, onSolved }) {
  return (
    <div
      className="overlay puzzle-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Learning puzzle"
    >
      <div className="puzzle-card" style={{ alignItems: 'stretch' }}>
        <UnifiedPuzzleCard
          game="snake-gophers"
          puzzle={puzzle}
          timeLimit={getSuggestedTimeLimit(puzzle, 35)}
          onSolved={onSolved}
          actionLabel="Solve to help Sammy catch the gopher!"
        />
      </div>
    </div>
  );
}
