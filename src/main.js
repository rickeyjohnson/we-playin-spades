import '@fontsource/anton';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import './styles/tokens.css';
import './styles/components.css';
import { mountApp } from './ui/app.js';
import { keepScreenAwake } from './ui/wakelock.js';

mountApp(document.getElementById('app'));
keepScreenAwake();
