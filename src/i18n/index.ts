import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import en from './en.json';
import hr from './hr.json';

void i18n.use(initReactI18next).init({
  resources: {
    hr: {translation: hr},
    en: {translation: en},
  },
  lng: 'hr',
  fallbackLng: 'hr',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
