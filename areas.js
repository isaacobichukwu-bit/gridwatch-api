// Areas users can pick from. Using a fixed list means everyone spells
// an area the same way, so the area summary counts work properly.
const AREAS = {
  'East Legon': 'Accra',
  'Madina': 'Accra',
  'Adenta': 'Accra',
  'Legon': 'Accra',
  'Osu': 'Accra',
  'Spintex': 'Accra',
  'Dansoman': 'Accra',
  'Kasoa': 'Accra',
  'Tema Community 25': 'Tema',
  'Adum': 'Kumasi',
  'Ayeduase': 'Kumasi',
  'Bantama': 'Kumasi'
};

const BACKUPS = ['Inverter', 'Solar', 'Power Bank', 'Generator', 'None'];
const STATUSES = ['Power On', 'Outage', 'Low Voltage'];

module.exports = { AREAS, BACKUPS, STATUSES };
