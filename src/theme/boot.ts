import { savedMode } from './preferences'

// Inlined before the styles so a returning reader sees their own palette on first paint.
document.documentElement.dataset.theme = savedMode()
