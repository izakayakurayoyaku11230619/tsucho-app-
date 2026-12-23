import { getTsuchoRecords, saveTsuchoRecords, syncBaselineFromServer } from './storage.js?v=20261224a';
import { localToday } from './storeLogic.js?v=20261224a';

export function exportBackup() {
  const data = { version: 1, exportedAt: new Date().toISOString(), tsuchoRecords: getTsuchoRecords() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tsucho-app-backup_${localToday()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function importBackup(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  const records = data.tsuchoRecords || [];
  await syncBaselineFromServer();
  saveTsuchoRecords(records);
  return { count: records.length };
}
