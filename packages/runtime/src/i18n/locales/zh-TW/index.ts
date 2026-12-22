import dialogs from './dialogs.json';
import editor from './editor.json';
import files from './files.json';
import native from './native.json';
import quickOpen from './quick-open.json';
import settings from './settings.json';
import shell from './shell.json';

export default { ...dialogs, ...editor, ...files, ...native, ...quickOpen, ...settings, ...shell };
