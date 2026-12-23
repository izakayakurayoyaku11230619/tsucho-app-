// 保存まわりの計算だけを集めたもの(通信も画面も使わないので、node でテストできる)。

/** 今日の日付 YYYY-MM-DD(その端末の時計)。toISOString は世界標準時なので、朝9時前だと前日になる。 */
export function localToday(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/**
 * 今の明細と、サーバーにあると分かっている中身(ID→JSON)を比べ、書く明細と消すIDだけを返す。
 * ほかの端末が足した(この端末がまだ知らない)明細は、消す対象に入らない。
 */
export function diffRecords(records, persisted) {
  const sets = [];
  const ids = new Set();
  for (const record of records) {
    ids.add(record.id);
    const json = JSON.stringify(record);
    if (persisted.get(record.id) !== json) sets.push({ record, json });
  }
  const deletes = [...persisted.keys()].filter((id) => !ids.has(id));
  return { sets, deletes };
}

/**
 * 口座リストの合流。base(前に合わせた時点)→ wanted(この端末の今)で変わった口座だけを server に当てる。
 */
export function mergeAccountList(base, wanted, server) {
  const norm = (a) => (typeof a === 'string'
    ? { name: a, accountNumber: '', entityType: '', accountKind: '' }
    : { entityType: '', accountKind: '', ...a });
  const toMap = (list) => new Map((list || []).map((a) => { const n = norm(a); return [n.name, n]; }));
  const b = toMap(base);
  const w = toMap(wanted);
  const out = toMap(server);
  for (const name of b.keys()) if (!w.has(name)) out.delete(name);
  for (const [name, acc] of w) {
    const before = b.get(name);
    const current = out.get(name);
    if (!before) { out.set(name, { ...current, ...acc }); continue; }
    const changed = Object.keys(acc).filter((k) => acc[k] !== before[k]);
    if (!changed.length) continue;
    out.set(name, current ? { ...current, ...Object.fromEntries(changed.map((k) => [k, acc[k]])) } : acc);
  }
  return [...out.values()];
}

/** 明細を、1つが maxBytes 以下のJSON文字列に分ける(Firestoreの1文書は約1MBまで)。 */
export function packRecords(records, maxBytes = 700000) {
  const enc = new TextEncoder();
  const parts = [];
  let buf = [];
  let size = 2;
  for (const r of records) {
    const json = JSON.stringify(r);
    const bytes = enc.encode(json).length + 1;
    if (buf.length && size + bytes > maxBytes) {
      parts.push(`[${buf.join(',')}]`);
      buf = [];
      size = 2;
    }
    buf.push(json);
    size += bytes;
  }
  if (buf.length) parts.push(`[${buf.join(',')}]`);
  return parts;
}
