// Mural Defterim liste aracı (günlük tarama kullanır).
//   node araclar/veri.mjs birlestir <asil.js> <diger.js> <cikti.js>
//       Asıl listeyi (Mac) temel alır; yalnızca diğerinde olan kayıtları sona ekler.
//   node araclar/veri.mjs dogrula <yeni.js> [<onceki.js>]
//       Alanları denetler; önceki listede olup yenisinde olmayan kayıt varsa hata verir.
import fs from "node:fs";
import vm from "node:vm";

const SUZGEC = /^window\.MURAL_DATA = window\.MURAL_DATA\.filter\(.*$/m;

// Sondaki ABD süzgeci çalıştırılmaz; yoksa ABD dışı kayıtlar denetimden gizlenir.
function oku(yol) {
  const metin = fs.readFileSync(yol, "utf8");
  const ortam = { window: {} };
  vm.runInNewContext(metin.replace(SUZGEC, ""), ortam, { timeout: 5000 });
  const { MURAL_DATA: kayitlar, MURAL_UPDATED: tarih } = ortam.window;
  if (!Array.isArray(kayitlar)) throw new Error(`${yol}: MURAL_DATA bulunamadı`);
  return { metin, kayitlar, tarih };
}

const abd = (o) => /^[A-Z]{2}$/.test(o.state || "");

function birlestir(asilYol, digerYol, ciktiYol) {
  const asil = oku(asilYol);
  const diger = oku(digerYol);
  const idler = new Set(asil.kayitlar.map((o) => o.id));
  const adresler = new Set(asil.kayitlar.map((o) => o.url).filter(Boolean));
  const eksik = diger.kayitlar.filter((o) => !idler.has(o.id) && abd(o));
  let metin = asil.metin;
  if (eksik.length) {
    const son = metin.lastIndexOf("\n];");
    if (son < 0) throw new Error("Dizinin sonu bulunamadı");
    const bas = metin.slice(0, son).replace(/,?\s*$/, "");
    metin = bas + ",\n" + eksik.map((o) => " " + JSON.stringify(o)).join(",\n") + metin.slice(son);
  }
  if (diger.tarih > asil.tarih) {
    metin = metin.replace(/window\.MURAL_UPDATED="[^"]*"/, () => `window.MURAL_UPDATED="${diger.tarih}"`);
  }
  fs.writeFileSync(ciktiYol, metin);
  console.log(`Asıl: ${asil.kayitlar.length}, eklenen: ${eksik.length}`);
  for (const o of eksik) {
    console.log(`+ ${o.id}${adresler.has(o.url) ? "  (DİKKAT: aynı adres listede var, yineleme olabilir)" : ""}`);
  }
}

function dogrula(yeniYol, oncekiYol) {
  const { metin, kayitlar, tarih } = oku(yeniYol);
  const hatalar = [];
  if (!SUZGEC.test(metin)) hatalar.push("Dosyanın sonundaki ABD süzgeci silinmiş");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih || "")) hatalar.push("MURAL_UPDATED tarihi hatalı");
  const gorulen = new Set();
  for (const o of kayitlar) {
    if (!o.id || !o.title) hatalar.push(`${o.id || "?"}: id ya da başlık yok`);
    if (gorulen.has(o.id)) hatalar.push(`${o.id}: aynı id iki kez var`);
    gorulen.add(o.id);
    if (!abd(o)) hatalar.push(`${o.id}: ABD dışı (${o.state})`);
    if (o.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(o.deadline)) hatalar.push(`${o.id}: son tarih biçimi hatalı`);
    if (!["mural", "kamu", "tasarim", "roster"].includes(o.type)) hatalar.push(`${o.id}: tür hatalı (${o.type})`);
    if (!["evet", "hayir", "dogrula"].includes(o.fl)) hatalar.push(`${o.id}: fl hatalı (${o.fl})`);
  }
  if (oncekiYol) {
    for (const o of oku(oncekiYol).kayitlar) if (!gorulen.has(o.id)) hatalar.push(`${o.id}: kayıt kaybolmuş`);
  }
  if (hatalar.length) {
    console.error(hatalar.join("\n"));
    process.exit(1);
  }
  console.log(`Tamam: ${kayitlar.length} kayıt, son tarama ${tarih}`);
}

const [komut, ...yollar] = process.argv.slice(2);
if (komut === "birlestir" && yollar.length === 3) birlestir(...yollar);
else if (komut === "dogrula" && yollar.length >= 1) dogrula(...yollar);
else {
  console.error("Kullanım: veri.mjs birlestir <asil> <diger> <cikti> | dogrula <yeni> [<onceki>]");
  process.exit(2);
}
