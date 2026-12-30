import { RoomBase } from './base.js';
import { EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { ic } from '../shared/util.js';
export class More extends RoomBase {
  setConfig(c) {
    this.style_ = 'more';
    super.setConfig({ ...c, layout: 'popups', rooms: [] });
  }
  static getStubConfig() {
    return {};
  }
  static getConfigForm() {
    return form([
      F('gate', EN('cover'), 'Gate'),
      F('pump', EN('switch'), 'Pump'),
      {
        name: 'announce',
        type: 'expandable',
        title: 'Announcements',
        schema: [
          F('message', EN('input_text'), 'Message'),
          F('voice', EN('input_select'), 'Voice'),
          F('volume', EN('input_number'), 'Volume'),
          F('script', EN('script'), 'Script that speaks it'),
        ],
      },
    ]);
  }
  body() {
    return `<button class="mr" data-o="say" aria-label="Gate, pump and announcements">${ic('dots-horizontal')}</button>`;
  }
}

register(
  'glaze-more-badge',
  More,
  { name: 'Glaze gate, pump and announce', description: 'Opens the gate, pump and announcements' },
  'customBadges',
);
