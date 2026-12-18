import type { ComponentType } from 'react';
import type { ExerciseType } from '../types';
import type { MechProps } from './mechanics/common';
import { SingleChoice, MultiSelect } from './mechanics/Choice';
import { ClickOption, FillGap, DragDrop, Transformation } from './mechanics/Inline';
import { SentenceBuilder } from './mechanics/Builder';
import { FindMistake, ErrorParagraph } from './mechanics/Mistake';
import { Matching, Sorting } from './mechanics/Match';
import { InteractiveText } from './mechanics/Text';
import { Flashcard } from './mechanics/Flashcard';

// Universal exercise engine: every question type maps to one renderer.
// New content needs only JSON; new mechanics need one entry here + a grader case.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MECHANICS: Record<ExerciseType, ComponentType<MechProps<any>>> = {
  multiple_choice: SingleChoice,
  odd_one_out: SingleChoice,
  context_detective: SingleChoice,
  correct_incorrect: SingleChoice,
  multi_select: MultiSelect,
  click_option: ClickOption,
  fill_gap: FillGap,
  drag_drop: DragDrop,
  transformation: Transformation,
  sentence_builder: SentenceBuilder,
  find_mistake: FindMistake,
  error_paragraph: ErrorParagraph,
  matching: Matching,
  meaning_difference: Matching,
  sorting: Sorting,
  interactive_text: InteractiveText,
  dialogue: InteractiveText,
  flashcard: Flashcard,
};

export const SINGLE_OPTION_TYPES: ExerciseType[] = ['multiple_choice', 'odd_one_out', 'context_detective', 'correct_incorrect', 'click_option', 'drag_drop'];
