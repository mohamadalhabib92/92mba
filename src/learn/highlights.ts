/**
 * File du jour : les cartes nées d'un surlignage passent devant,
 * puis le reste de ce qui est dû. Plafond = séance existante (10).
 * Rien n'est inventé si moins de cartes sont dues, et aucune carte n'est retirée du disque.
 */
import type { HighlightName } from '../theme';
import type { StudyModule } from './types';
import { dueAt } from './srs';
import { REVIEW_SESSION, reviewIds, snapHighlightColor, type ReaderMark, type StudyState } from './study';

export type HighlightFilter = 'all' | HighlightName;

/** Liste filtrée. Les passages sans couleur comptent comme jaunes. Le tableau d'origine n'est pas modifié. */
export function filterMarks(marks: readonly ReaderMark[], color: HighlightFilter): ReaderMark[] {
  if (color === 'all') return marks.slice();
  return marks.filter((mark) => snapHighlightColor(mark.color) === color);
}

export type ReviewSession = { ids: string[]; opened: number };

/** Séance figée : au plus 10 cartes, sans doublon, sans en ajouter ensuite. */
export function openReviewSession(ids: readonly string[]): ReviewSession {
  const unique: string[] = [];
  for (const id of ids) {
    if (!id || unique.includes(id)) continue;
    unique.push(id);
    if (unique.length === REVIEW_SESSION) break;
  }
  return { ids: unique, opened: unique.length };
}

/** Retire la carte notée. N'en fait pas entrer une nouvelle. */
export function finishCard(session: ReviewSession, cardId: string): ReviewSession {
  return { ids: session.ids.filter((id) => id !== cardId), opened: session.opened };
}

export function highlightCardIds(study: StudyState): Set<string> {
  const ids = new Set<string>();
  for (const mark of study.marks) {
    if (mark.cardId) ids.add(mark.cardId);
  }
  return ids;
}

export function dailyReviewIds(modules: StudyModule[], study: StudyState, now: number): string[] {
  const fromMarks = highlightCardIds(study);
  const dueAtOf = (id: string) => {
    const memory = study.cards[id];
    return memory ? dueAt(memory, study.scheduler) : 0;
  };
  return reviewIds(modules, study, now)
    .slice()
    .sort((a, b) => {
      const group = (fromMarks.has(a) ? 0 : 1) - (fromMarks.has(b) ? 0 : 1);
      if (group !== 0) return group;
      return dueAtOf(a) - dueAtOf(b);
    })
    .slice(0, REVIEW_SESSION);
}
