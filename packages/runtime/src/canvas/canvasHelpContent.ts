import { t } from '../i18n';
import { getCommand, type CanvasCommandId } from './canvasCommands';

export const CANVAS_HELP_CONTENT: Record<
  string,
  { title: string; body: string; shortcut?: string }
> = {
  'canvas-nav-overview': {
    title: t('Return to overview'),
    body: t('Return to the board view from before you started browsing screens.'),
  },
  'canvas-nav-up': {
    title: t('Up one level'),
    body: t('Show the parent screen, or return to the overview from a top-level screen.'),
  },
  'canvas-nav-previous': {
    title: t('Previous screen'),
    body: t('Move the camera to the previous screen at this level.'),
  },
  'canvas-nav-next': {
    title: t('Next screen'),
    body: t('Move the camera to the next screen at this level. Choose Explore links to drill down.'),
  },
  'canvas-tool-arrow-selector-tool': {
    title: t('Select cards'),
    body: t('Select and move cards. Hold Shift to select more than one.'),
    shortcut: 'V',
  },
  'canvas-tool-pan-tool': {
    title: t('Pan the board'),
    body: t('Drag to move around the board. Hold Space to pan temporarily.'),
    shortcut: 'H',
  },
  'canvas-tool-sticky-note-2': {
    title: t('Add a sticky note'),
    body: t('Place a sticky note at the center of the view.'),
    shortcut: 'N',
  },
  'canvas-tool-title': {
    title: t('Add text'),
    body: t('Place a text card at the center of the view.'),
    shortcut: 'T',
  },
  'canvas-tool-image': {
    title: t('Add an image'),
    body: t('Add an image card to the board.'),
  },
  'canvas-tool-crop-square': {
    title: t('Add a frame'),
    body: t('Organize related cards inside a frame.'),
    shortcut: 'F',
  },
  'canvas-tool-description': {
    title: t('Add a document'),
    body: t('Choose an existing file or shared document to show on the board.'),
  },
  'canvas-tool-add-comment': {
    title: t('Place a comment pin'),
    body: t('Choose a point on the board to start a comment thread.'),
    shortcut: 'M',
  },
  'canvas-tool-bookmark-add': {
    title: t('Save starting view'),
    body: t('Save the current position and zoom as this board’s starting view.'),
  },
  'canvas-zoom-map': {
    title: t('Toggle minimap'),
    body: t('Show or hide the board overview used to navigate between cards.'),
  },
  'canvas-zoom-remove': {
    title: t('Zoom out'),
    body: t('Show more of the board.'),
    shortcut: getCommand('zoom-out').shortcut,
  },
  'canvas-zoom-add': {
    title: t('Zoom in'),
    body: t('See the cards in more detail.'),
    shortcut: getCommand('zoom-in').shortcut,
  },
  'canvas-zoom-fit-screen': {
    title: t('Fit board'),
    body: t('Fit every card into the current view.'),
    shortcut: 'Shift+1',
  },
  'canvas-zoom-options': {
    title: t('Zoom and view options'),
    body: t('Choose a zoom level, fit the selection, or toggle the grid and smart guides.'),
  },
  'canvas-selection-align': {
    title: t('Align cards'),
    body: t('Line up selected cards by their edges or centers.'),
  },
  'canvas-selection-distribute': {
    title: t('Distribute cards'),
    body: t('Space selected cards evenly horizontally or vertically.'),
  },
  'canvas-selection-color': {
    title: t('Card color'),
    body: t('Set a color for the selected notes, text cards, or frames.'),
  },
  'canvas-selection-comment': {
    title: t('Comment on card'),
    body: t('Start or view the comment thread for this card.'),
  },
  'canvas-selection-history': {
    title: t('Card history'),
    body: t('Browse revisions of the document shown in this card.'),
  },
};

const commandBodies: Partial<Record<CanvasCommandId, string>> = {
  tidy: t('Arrange selected cards into a tidy grid.'),
  group: t('Group selected cards so they can be selected and moved together.'),
  ungroup: t('Let cards in the selected group be selected and moved separately.'),
  lock: t('Prevent selected cards from being moved or resized.'),
  unlock: t('Allow selected cards to be moved and resized again.'),
  duplicate: t('Create copies of the selected cards.'),
  'bring-front': t('Place selected cards in front of overlapping cards.'),
  'send-back': t('Place selected cards behind overlapping cards.'),
  delete: t('Remove the selection from this board. Referenced files are kept.'),
};
for (const [id, body] of Object.entries(commandBodies)) {
  const command = getCommand(id as CanvasCommandId);
  CANVAS_HELP_CONTENT[`canvas-command-${id}`] = {
    title: command.label,
    body,
    ...(command.shortcut
      ? { shortcut: command.shortcut.replace('Mod', 'Cmd') }
      : {}),
  };
}
