import { useMemo, useState } from 'react';
import { DataGrid, type GridColumn, type GridLocale } from '@tablio/react';
import { FilterBuilder } from '@tablio/react/filters';
import { ar, de, es, fr, he, hi, ta } from '@tablio/react/locales';
import '@tablio/react/style.css';

type Country = { id: string; area: number; population: number };
const rows: Country[] = [
  { id: 'IN', area: 3_287_263, population: 1_428_600_000 }, { id: 'EG', area: 1_010_408, population: 112_700_000 },
  { id: 'DE', area: 357_592, population: 83_300_000 }, { id: 'FR', area: 551_695, population: 68_200_000 },
  { id: 'ES', area: 505_990, population: 48_300_000 }, { id: 'MX', area: 1_964_375, population: 128_500_000 },
  { id: 'JP', area: 377_975, population: 124_500_000 }, { id: 'BR', area: 8_515_767, population: 211_100_000 },
  { id: 'KE', area: 580_367, population: 55_100_000 }, { id: 'CA', area: 9_984_670, population: 40_100_000 },
  { id: 'JO', area: 89_342, population: 11_300_000 }, { id: 'SE', area: 450_295, population: 10_500_000 },
];
const en: GridLocale = { code: 'en' };
// The grid's own text comes from the locale. Column names are yours to translate.
const languages: Record<string, { name: string; locale: GridLocale; headers: [string, string, string] }> = {
  en: { name: 'English', locale: en, headers: ['Country', 'Population', 'Area (km²)'] },
  ar: { name: 'العربية', locale: ar, headers: ['الدولة', 'السكان', 'المساحة (كم²)'] },
  he: { name: 'עברית', locale: he, headers: ['מדינה', 'אוכלוסייה', 'שטח (קמ״ר)'] },
  hi: { name: 'हिन्दी', locale: hi, headers: ['देश', 'जनसंख्या', 'क्षेत्रफल (किमी²)'] },
  ta: { name: 'தமிழ்', locale: ta, headers: ['நாடு', 'மக்கள்தொகை', 'பரப்பளவு (கிமீ²)'] },
  fr: { name: 'Français', locale: fr, headers: ['Pays', 'Population', 'Superficie (km²)'] },
  de: { name: 'Deutsch', locale: de, headers: ['Land', 'Bevölkerung', 'Fläche (km²)'] },
  es: { name: 'Español', locale: es, headers: ['País', 'Población', 'Superficie (km²)'] },
};
const getRowId = (row: Country) => row.id;

export default function LocalizationExample() {
  const [language, setLanguage] = useState('ar');
  const { locale, headers } = languages[language];
  const columns = useMemo<GridColumn<Country>[]>(() => {
    const names = new Intl.DisplayNames([language], { type: 'region' });
    const number = (value: unknown) => Number(value).toLocaleString(language);
    return [
      // "left" is the start edge, so this column is pinned on the right in Arabic and Hebrew.
      { id: 'name', header: headers[0], width: 180, pinned: 'left', valueGetter: row => names.of(row.id) ?? row.id },
      { id: 'population', header: headers[1], width: 180, filterType: 'number', format: number },
      { id: 'area', header: headers[2], width: 180, filterType: 'number', format: number },
    ];
  }, [language, headers]);
  return <div>
    <div className="demo-controls"><label>Language <select value={language} onChange={event => setLanguage(event.target.value)}>
      {Object.entries(languages).map(([code, item]) => <option key={code} value={code} lang={code}>{item.name}</option>)}</select></label></div>
    {/* lang tells screen readers which voice to use. */}
    <div lang={language}>
      <FilterBuilder key={language} columns={columns} locale={locale} />
      <DataGrid rows={rows} columns={columns} getRowId={getRowId} locale={locale} height={440}
        showToolbar showQuickFilter enableRowSelection enableGrouping pagination pageSize={8} pageSizeOptions={[8, 12]} />
    </div>
  </div>;
}
